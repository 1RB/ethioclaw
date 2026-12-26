import { useComposerUi } from "../store/use-composer-ui";
import { unlockSpeech } from "./unlock-speech";

/** Call it inside the tap, or iOS won't let the answers be spoken. */
export function openVoice(): void {
  unlockSpeech();
  useComposerUi.setState({ isVoiceOpen: true });
}
