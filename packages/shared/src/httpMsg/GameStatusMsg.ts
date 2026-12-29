import { Character, GameStatus } from "../GameDefs";
import { day, PlayerDef, PublicPlayerDef } from "../ModelDefs";
import type { GameEndMsg } from "../WSMsg/GameEnd";

export interface GameStatusRequest {}

export type GameStatusResponse = {
  players: PublicPlayerDef[];
  self: PlayerDef;
  curDay: day;
  gameStatus: GameStatus;
  needingCharacters?: Character[];
  /** 当前阶段剩余秒数，-1 表示不限时 */
  remainingSeconds?: number;
  winner?: GameEndMsg["winner"];
};
