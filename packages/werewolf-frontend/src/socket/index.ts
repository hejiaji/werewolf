import { io } from "socket.io-client";
import { Events, TokenDef, WS_PATH } from "@werewolf/shared";
import type { GameEndMsg } from "@werewolf/shared/src/WSMsg/GameEnd";
import type { RefreshPlayerMsg } from "@werewolf/shared/src/WSMsg/RoomJoin";
import { getGameStatus } from "../http/gameStatus";
import { showDialog } from "../reactivity/dialog";
import {
  applyGameStatus,
  clearGame,
  date,
  gameStatus,
  needingCharacters,
  self,
} from "../reactivity/game";
import { roomNumber } from "../reactivity/joinRoom";
import { resetAct } from "../reactivity/playAction";
import {
  showActions,
  showCharacter,
  showEvents,
  showMemo,
} from "../reactivity/playPage";
import {
  isRestoring,
  isSyncing,
  isReconnecting,
  resetConnectionState,
  flashReconnected,
} from "../reactivity/reconnecting";
import router from "../router";
import { SERVER_DOMAIN } from "../server";
import { clearToken, getToken } from "../utils/token";
import changeStatus from "./changeStatus";
import gameEnd from "./gameEnd";
import refreshPlayersInfo from "./refreshPlayersInfo";
import showWSMsg from "./showWSMsg";

let session: ReturnType<typeof connectRoom> | undefined;

function closeMenus() {
  resetAct();
  showActions.value = false;
  showCharacter.value = false;
  showEvents.value = false;
  showMemo.value = false;
}

function leaveRoom() {
  session?.stop();
  session = undefined;
  resetConnectionState();
  closeMenus();
  clearGame();
}

function showCurrentRoom() {
  const route = router.currentRoute.value;
  if (date.value >= 0) {
    if (route.name !== "play") return router.replace({ name: "play" });
  } else if (
    route.name !== "waitRoom" ||
    route.query.number !== roomNumber.value
  ) {
    return router.replace({
      name: "waitRoom",
      query: { number: roomNumber.value },
    });
  }
}

// A single connection follows the player between the lobby and the game.
// Reloads and the home screen's resume button use the same saved credentials.
export function syncRoomRoute() {
  const { name, query } = router.currentRoute.value;
  if (name !== "waitRoom" && name !== "play") {
    if (session) leaveRoom();
    return;
  }

  const token = getToken();
  if (
    !token ||
    (session && session.id !== token.ID) ||
    (name === "waitRoom" && query.number && query.number !== token.roomNumber)
  ) {
    leaveRoom();
    showDialog("未加入该房间或房间已过期");
    router.replace({ name: "home" });
    return;
  }

  if (session) {
    if (!isRestoring.value) showCurrentRoom();
    return;
  }
  roomNumber.value = token.roomNumber;
  isRestoring.value = true;
  session = connectRoom(token);
}

function connectRoom(token: TokenDef) {
  const socket = io(SERVER_DOMAIN, { path: WS_PATH });
  let revision = 0;
  let retry: number | undefined;
  let winner: GameEndMsg["winner"] | undefined;
  let legacyServer = false;

  function invalidate() {
    ++revision;
    window.clearTimeout(retry);
  }

  async function sync() {
    if (!socket.connected) return;
    invalidate();
    isSyncing.value = true;
    const request = revision;
    const data = await getGameStatus(!needingCharacters.value.length);
    // A newer event, disconnection or navigation supersedes this response.
    if (request !== revision) return;
    if (getToken()?.ID !== token.ID) {
      router.replace({ name: "home" });
      return;
    }
    if (data === "expired") {
      clearToken();
      leaveRoom();
      showDialog("房间已失效，请重新加入或创建房间");
      router.replace({ name: "home" });
      return;
    }
    if (!data || data.self?._id !== token.ID) {
      isReconnecting.value = true;
      retry = window.setTimeout(sync, 3000);
      return;
    }

    legacyServer = data.remainingSeconds === undefined;
    const phaseChanged =
      date.value !== data.curDay || gameStatus.value !== data.gameStatus;
    if (phaseChanged || self.value.character !== data.self.character)
      closeMenus();
    applyGameStatus(data);
    winner = data.winner ?? winner;
    if (winner) {
      clearToken();
      gameEnd({ winner });
      leaveRoom();
      return;
    }

    if (phaseChanged && data.curDay >= 0 && !isRestoring.value) {
      changeStatus(data.gameStatus);
    }
    await showCurrentRoom();
    if (request !== revision) return;
    if (isReconnecting.value) flashReconnected();
    isRestoring.value = false;
    isSyncing.value = false;
    isReconnecting.value = false;
  }

  function rejoin(fresh: boolean) {
    invalidate();
    isSyncing.value = true;
    // Old servers cannot confirm a subscription. Use a fresh transport on return.
    if (legacyServer) {
      if (!fresh) return socket.disconnect().connect();
      socket.emit(Events.ROOM_JOIN, token.roomNumber);
      return sync();
    }
    const request = revision;
    socket
      .timeout(fresh ? 1000 : 2500)
      .emit(Events.ROOM_JOIN, token.roomNumber, (err: Error | null) => {
        if (request !== revision || !socket.connected) return;
        // On resume a socket can still report connected after the OS dropped it.
        if (err && !fresh) {
          socket.disconnect().connect();
        } else {
          sync();
        }
      });
  }

  function resume() {
    if (document.hidden) return;
    if (getToken()?.ID !== token.ID) return syncRoomRoute();
    if (socket.connected) rejoin(false);
    else {
      isReconnecting.value = true;
      socket.connect();
    }
  }

  function disconnected() {
    invalidate();
    isReconnecting.value = true;
    // Socket.IO retries transport errors, but not a server-initiated disconnect.
    if (!socket.active) retry = window.setTimeout(() => socket.connect(), 2000);
  }

  function updatePlayers(roster: RefreshPlayerMsg) {
    // Don't let an older status response overwrite a more recent seat change.
    if (isSyncing.value) sync();
    else refreshPlayersInfo(roster);
  }

  socket.on("disconnect", disconnected);
  socket.on("connect_error", disconnected);
  socket.on("connect", () => rejoin(true));
  socket.on(Events.ROOM_JOIN, updatePlayers);
  socket.on(Events.SEAT_CHANGE, updatePlayers);
  socket.on(Events.ROLE_ASSIGN, sync);
  socket.on(Events.CHANGE_STATUS, sync);
  socket.on(Events.SHOW_MSG, showWSMsg);
  socket.on(Events.GAME_BEGIN, () => {
    localStorage.removeItem("memo");
    showDialog("游戏开始, 天黑请闭眼👁️");
    // The server immediately follows GAME_BEGIN with CHANGE_STATUS.
  });
  socket.on(Events.GAME_RESTART, () => {
    showDialog("重回大厅");
    sync();
  });
  socket.on(Events.GAME_END, (msg: GameEndMsg) => {
    winner = msg.winner;
    sync();
  });

  function pageShown(event: PageTransitionEvent) {
    if (event.persisted) resume();
  }

  document.addEventListener("visibilitychange", resume);
  window.addEventListener("pageshow", pageShown);
  window.addEventListener("online", resume);
  window.addEventListener("offline", disconnected);
  window.addEventListener("storage", syncRoomRoute);

  return {
    id: token.ID,
    stop() {
      invalidate();
      socket.removeAllListeners();
      socket.disconnect();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", pageShown);
      window.removeEventListener("online", resume);
      window.removeEventListener("offline", disconnected);
      window.removeEventListener("storage", syncRoomRoute);
    },
  };
}
