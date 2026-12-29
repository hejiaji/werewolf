import { groupedGameEvents } from "../reactivity/computeGameEvents";
import { showDialog } from "../reactivity/dialog";
import { players, self } from "../reactivity/game";
import { roomNumber } from "../reactivity/joinRoom";
import { saveRecord } from "../reactivity/record";
import router from "../router";
import { GameEndMsg } from "@werewolf/shared/src/WSMsg/GameEnd";
import { PlayerDef } from "@werewolf/shared";

export default function gameEnd(msg: GameEndMsg) {
  const time = Date.now();

  saveRecord(
    groupedGameEvents.value,
    roomNumber.value,
    self.value,
    players.value as PlayerDef[],
    time,
  );

  showDialog(
    `<b>游戏结束</b> </br> 获胜者为${
      msg.winner === "WEREWOLF" ? "狼人" : "村民"
    }`,
  );

  router.replace({
    name: "review-detail",
    query: {
      roomNumber: roomNumber.value,
      time,
    },
  });
}
