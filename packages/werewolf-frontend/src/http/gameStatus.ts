import request from "./_request";
import { GameStatusResponse } from "@werewolf/shared/src/httpMsg/GameStatusMsg";
import { initRoom } from "./room";

export async function getGameStatus(
  needsRoomConfig: boolean,
): Promise<GameStatusResponse | "expired" | null> {
  const res = await request<GameStatusResponse>(
    { url: "/game/status", method: "POST", data: {}, timeout: 10000 },
    true,
  );
  // Only the status endpoint uses these codes for missing rooms/players.
  if (res?.status === 400 || res?.status === 401) return "expired";
  if (res?.status !== 200) return null;

  const status = res.data;
  if (
    !status?.self ||
    !Array.isArray(status.players) ||
    typeof status.curDay !== "number"
  )
    return null;
  if (status.curDay < 0 && !status.needingCharacters && needsRoomConfig) {
    // Servers predating the expanded status response provide lobby size separately.
    const room = await initRoom({});
    if (room?.status !== 200) return null;
    status.needingCharacters = room.data.needingCharacters;
  }
  return status;
}
