import { ArrowUp, Check, Mic } from "lucide-react";
import type { ComposerState } from "../contract";
import { ComposerButton } from "./composer-button";

const keepFocus = (event: React.MouseEvent) => event.preventDefault();

interface FieldControlsProps {
  state: ComposerState;
  canSubmit: boolean;
  onMic: () => void;
  onSubmit: () => void;
}

/**
 * The microphone and Send. Each has its place and keeps it: whatever is under a
 * finger never becomes something else.
 */
export function FieldControls({
  state,
  canSubmit,
  onMic,
  onSubmit,
}: FieldControlsProps) {
  const isListening = state.mic === "on";
  return (
    <div className="col-start-2 flex gap-2 pr-1">
      {state.mic !== "hidden" && (
        <ComposerButton
          label="Dictate"
          look={isListening ? "live" : "quiet"}
          aria-pressed={isListening}
          onMouseDown={keepFocus}
          onClick={onMic}
          // With large text, the words need the room more
          className={isListening ? undefined : "@max-[11rem]:hidden"}
        >
          <Mic />
        </ComposerButton>
      )}
      <ComposerButton
        label={state.action === "save" ? "Save" : "Send"}
        look="solid"
        // Not `disabled`, which would let a tap close the keyboard
        aria-disabled={!canSubmit}
        onMouseDown={keepFocus}
        onClick={onSubmit}
      >
        {state.action === "save" ? <Check /> : <ArrowUp />}
      </ComposerButton>
    </div>
  );
}
