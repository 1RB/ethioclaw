import type { ComposerState } from "../contract";

interface ComposerFacts {
  isEditing: boolean;
  isReplying: boolean;
  /** The edited text can be saved, or the draft can be sent. */
  canSubmit: boolean;
  hasText: boolean;
  images: number;
  isListening: boolean;
  canDictate: boolean;
  hasDone: boolean;
}

/** The one place that decides which controls the row shows. */
export function getComposerState({
  isEditing,
  isReplying,
  canSubmit,
  hasText,
  images,
  isListening,
  canDictate,
  hasDone,
}: ComposerFacts): ComposerState {
  if (isEditing) {
    return {
      type: "editing",
      leading: null,
      trailing: canSubmit ? "save" : "save_disabled",
      inField: null,
      bar: "edit",
      thumbnails: 0,
      notice: hasDone ? "already_done" : null,
    };
  }
  const bar = isReplying ? "reply" : null;
  if (isListening) {
    return {
      type: "dictating",
      leading: "plus",
      trailing: "done",
      inField: canSubmit ? "send" : null,
      bar,
      thumbnails: images,
    };
  }
  if (hasText || images > 0) {
    return {
      type: "draft",
      leading: "plus",
      trailing: "send",
      inField: canDictate ? "mic" : null,
      bar,
      thumbnails: images,
    };
  }
  return {
    type: "empty",
    leading: "plus",
    trailing: canDictate ? "mic" : "send_disabled",
    inField: null,
    bar,
    thumbnails: 0,
  };
}
