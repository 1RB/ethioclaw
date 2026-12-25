import type { ComposerState } from "../contract";

interface ComposerFacts {
  isEditing: boolean;
  isReplying: boolean;
  isListening: boolean;
  canDictate: boolean;
}

/** The one place that decides which controls there are. */
export function getComposerState({
  isEditing,
  isReplying,
  isListening,
  canDictate,
}: ComposerFacts): ComposerState {
  if (isEditing) {
    return { canAdd: false, mic: "hidden", action: "save", bar: "edit" };
  }
  return {
    canAdd: true,
    mic: !canDictate ? "hidden" : isListening ? "on" : "off",
    action: "send",
    bar: isReplying ? "reply" : null,
  };
}
