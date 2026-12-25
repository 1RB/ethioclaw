import type { RefObject } from "react";
import { ArrowUp, Check, Mic } from "lucide-react";
import type { ComposerState } from "../contract";
import { ComposerButton } from "./composer-button";

const keepFocus = (event: React.MouseEvent) => event.preventDefault();

interface FieldControlsProps {
  state: ComposerState;
  canSubmit: boolean;
  /** Around the microphone. Dictation shows there that it hears something. */
  ringRef: RefObject<HTMLSpanElement | null>;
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
  ringRef,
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
          className={isListening ? "isolate" : "@max-[11rem]:hidden"}
        >
          {isListening && (
            <span
              ref={ringRef}
              aria-hidden
              className="bg-signal pointer-events-none absolute inset-0 -z-10 scale-110 rounded-full opacity-25 transition-[scale,opacity] duration-300 ease-out data-hearing:scale-120 data-hearing:opacity-35 data-hearing:duration-160"
            />
          )}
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
        // The ring may reach over here for a moment
        className="z-10"
      >
        {state.action === "save" ? <Check /> : <ArrowUp />}
      </ComposerButton>
    </div>
  );
}
