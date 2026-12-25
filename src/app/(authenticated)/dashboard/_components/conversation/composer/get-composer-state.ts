import type { ComposerState } from "../contract";

interface ComposerFacts {
  isEditing: boolean;
  isReplying: boolean;
  isListening: boolean;
  /** Whether listening began in an empty field. */
  startedEmpty: boolean;
  canDictate: boolean;
  /** Photos or pasted texts lie above the words. */
  hasStrip: boolean;
  isEmpty: boolean;
  /** A message is out and its reply hasn't begun. */
  isWaiting: boolean;
  isRunning: boolean;
}

/** The one place that decides which controls there are. */
export function getComposerState({
  isEditing,
  isReplying,
  isListening,
  startedEmpty,
  canDictate,
  hasStrip,
  isEmpty,
  isWaiting,
  isRunning,
}: ComposerFacts): ComposerState {
  if (isEditing) {
    return {
      canAdd: false,
      hasRoom: false,
      canStop: isRunning,
      mic: "hidden",
      end: "save",
      bar: "edit",
    };
  }
  const shared = {
    canAdd: true,
    hasRoom: hasStrip,
    canStop: false,
    bar: isReplying ? ("reply" as const) : null,
  };
  if (isListening) {
    // It stays under the finger that pressed it
    return { ...shared, mic: "on", end: startedEmpty ? "mic" : "send" };
  }
  if (isEmpty && (isRunning || isWaiting)) {
    return { ...shared, mic: "hidden", end: "stop" };
  }
  if (isEmpty && canDictate) {
    return { ...shared, mic: "off", end: "mic" };
  }
  // The microphone makes room for it. Nobody should have to empty the field first
  if (isRunning) {
    return { ...shared, mic: "hidden", canStop: true, end: "send" };
  }
  return { ...shared, mic: canDictate ? "off" : "hidden", end: "send" };
}
