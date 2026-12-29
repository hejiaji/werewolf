import { self } from "../reactivity/game";
import { AUDIO_CATEGORY, playAudio, stopBGAudio } from "../reactivity/audio";
import { GameStatus } from "@werewolf/shared";
import { getFirstNightResult } from "../http/gameGetHint";

export default async function changeStatus(status: GameStatus) {
  if (status === GameStatus.SHERIFF_ELECT) {
    stopBGAudio();
  }

  if (!self.value.isCreator) {
    return;
  }

  if (status === GameStatus.WOLF_KILL) {
    playAudio(AUDIO_CATEGORY.WOLF);
  } else if (status === GameStatus.SEER_CHECK) {
    playAudio(AUDIO_CATEGORY.SEER);
  } else if (status === GameStatus.WITCH_ACT) {
    playAudio(AUDIO_CATEGORY.WIZARD);
  } else if (status === GameStatus.HUNTER_CHECK) {
    playAudio(AUDIO_CATEGORY.HUNTER);
  } else if (status === GameStatus.SHERIFF_ELECT) {
    playAudio(AUDIO_CATEGORY.ENDING);
    await getFirstNightResult(false);
  }
}
