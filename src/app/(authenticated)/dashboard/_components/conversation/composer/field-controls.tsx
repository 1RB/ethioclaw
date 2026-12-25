import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { ArrowUp, Check, Mic, Square } from "lucide-react";
import { cn } from "~/lib/utils";
import type { ComposerState } from "../contract";
import { ComposerButton } from "./composer-button";
import { focusComposer } from "./composer-focus";
import { LeavingArrow } from "./leaving-arrow";

/** A tap this soon was still meant for what stood there before. */
const CHANGED_MS = 400;

const keepFocus = (event: React.MouseEvent) => event.preventDefault();
const ARRIVE =
  "transition-[scale,opacity] duration-160 ease-out starting:scale-75 starting:opacity-0";

interface FieldControlsProps {
  state: ComposerState;
  canSubmit: boolean;
  /** Around the microphone. Dictation shows there that it hears something. */
  ringRef: RefObject<HTMLSpanElement | null>;
  onMic: () => void;
  onStop: () => void;
  onSubmit: () => void;
}

/**
 * One button at the end of the field, for the one thing to do next. Only a page
 * has room for the microphone beside it.
 */
export function FieldControls({
  state,
  canSubmit,
  ringRef,
  onMic,
  onStop,
  onSubmit,
}: FieldControlsProps) {
  const { end, canStop } = state;
  const isListening = state.mic === "on";
  const changedAtRef = useRef(-Infinity);
  useEffect(() => {
    changedAtRef.current = performance.now();
  }, [end, canStop]);
  const heardAtRef = useRef(-Infinity);
  useEffect(() => {
    if (!isListening) return;
    return () => {
      heardAtRef.current = performance.now();
    };
  }, [isListening]);

  // The arrow goes with the message it sent
  const [sentCount, setSentCount] = useState(0);

  // What counts is what stood there as the finger came down
  const pressedAtRef = useRef(0);
  const isSettled = (event: React.MouseEvent, since: number) => {
    const at = event.detail === 0 ? performance.now() : pressedAtRef.current;
    return at - since > CHANGED_MS;
  };

  // A button that goes takes the focus along, also when it goes by itself
  const focusedRef = useRef<Element | null>(null);
  useLayoutEffect(() => {
    const focused = focusedRef.current;
    if (!focused || focused.isConnected) return;
    focusedRef.current = null;
    if (document.activeElement === document.body) focusComposer();
  });

  const stopButton = (
    <ComposerButton
      key="stop"
      label="Stop"
      look={end === "stop" ? "strong" : "quiet"}
      onMouseDown={keepFocus}
      onClick={(event) => {
        if (isSettled(event, changedAtRef.current)) onStop();
      }}
      // The arrow is on its way out first
      className={cn(ARRIVE, "not-data-pressed:delay-50")}
    >
      <Square className="size-3! fill-current" />
    </ComposerButton>
  );

  return (
    <div
      onPointerDownCapture={() => (pressedAtRef.current = performance.now())}
      onFocus={({ target }) => (focusedRef.current = target)}
      onBlur={({ target }) => {
        if (target.isConnected) focusedRef.current = null;
      }}
      className="relative col-start-3 row-start-1 flex gap-1 pr-1.5 group-data-long/field:row-start-2"
    >
      {sentCount > 0 && <LeavingArrow key={sentCount} />}
      {state.mic !== "hidden" && (
        <ComposerButton
          key={end === "mic" ? "end" : "beside"}
          label="Dictate"
          look={isListening ? "live" : "quiet"}
          aria-pressed={isListening}
          onMouseDown={keepFocus}
          onClick={(event) => {
            if (isListening || isSettled(event, changedAtRef.current)) onMic();
          }}
          className={cn(
            isListening && "isolate",
            end === "mic"
              ? ARRIVE
              : !isListening && "hidden group-data-long/field:flex",
            // Not with large text, where the words need the room more
            end !== "mic" && state.hasRoom && "@min-[15rem]:flex",
          )}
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
      {(end === "stop" || canStop) && stopButton}
      {(end === "send" || end === "save") && (
        <ComposerButton
          label={end === "save" ? "Save" : "Send"}
          look="solid"
          // Not `disabled`, which would let a tap close the keyboard
          aria-disabled={!canSubmit}
          onMouseDown={keepFocus}
          onClick={(event) => {
            // It ended by itself, right under the tap that was to end it
            if (!isSettled(event, heardAtRef.current)) return;
            if (canSubmit && end === "send") setSentCount((count) => count + 1);
            onSubmit();
          }}
          // The ring may reach over here for a moment
          className="z-10"
        >
          {end === "save" ? <Check /> : <ArrowUp />}
        </ComposerButton>
      )}
    </div>
  );
}
