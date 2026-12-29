import { computed, ref, Ref } from "vue";

import type { GameStatusResponse } from "@werewolf/shared/src/httpMsg/GameStatusMsg";
import {
  Character,
  day,
  GameStatus,
  PlayerDef,
  PublicPlayerDef,
  TIMEOUT,
} from "@werewolf/shared";

/** 玩家的公开信息 */
export const players: Ref<PublicPlayerDef[]> = ref([]);
/** 角色配置 */
export const needingCharacters = ref<Character[]>([]);
/** 自己的详细状态 */
const emptyPlayer: PlayerDef = {
  _id: "",
  character: "",
  hasVotedAt: [],
  index: 0,
  isAlive: false,
  isSheriff: false,
  name: "---",
  sheriffVotes: [],
  canBeVoted: false,
  isDying: false,
  isCreator: false,
};
export const self = ref<PlayerDef>(emptyPlayer);
/** 自己的角色 */
export const character = computed(
  () => (self.value && self.value.character) || "",
);
/** 天数 */
export const date = ref<day>(-1);
/** 当前游戏进程 */
export const gameStatus = ref<GameStatus>(GameStatus.WOLF_KILL);
/** 当前状态还有多结束 */
export const gameStatusTimeLeft = ref(-1);
let deadline: number | undefined;

export function updateCountdown() {
  gameStatusTimeLeft.value =
    deadline === undefined
      ? -1
      : Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

export function applyGameStatus(data: GameStatusResponse) {
  // Older servers don't send a deadline. Keep the current one on same-phase refresh.
  if (
    data.remainingSeconds !== undefined ||
    data.curDay !== date.value ||
    data.gameStatus !== gameStatus.value
  ) {
    const seconds = data.remainingSeconds ?? TIMEOUT[data.gameStatus];
    deadline =
      seconds < 0 || data.curDay < 0 ? undefined : Date.now() + seconds * 1000;
  }
  updateCountdown();

  date.value = data.curDay;
  gameStatus.value = data.gameStatus;
  players.value = data.players;
  self.value = data.self;
  if (data.needingCharacters) needingCharacters.value = data.needingCharacters;
}

export function clearGame() {
  players.value = [];
  self.value = emptyPlayer;
  needingCharacters.value = [];
  date.value = -1;
  deadline = undefined;
  updateCountdown();
}
