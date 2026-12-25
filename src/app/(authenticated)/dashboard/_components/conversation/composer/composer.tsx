"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp, Check, Mic } from "lucide-react";
import { getRefusal } from "~/clients/trpc/errors";
import { showActionToast } from "~/components/core/toast-notifications";
import { useMediaQuery } from "~/components/core/use-media-query";
import { cn } from "~/lib/utils";
import { MAX_MESSAGE_CHARS } from "~/server/api/routers/conversation/send-message.schema";
import { getBubbleText } from "../actions/get-bubble-text";
import { getDoneInTurn } from "../get-done-in-turn";
import { useFirstMessage } from "../thread/use-first-message";
import { useComposerUi } from "../store/use-composer-ui";
import { useConversation } from "../store/use-conversation";
import { useConversationActions } from "../store/use-conversation-actions";
import { unlockSpeech } from "../voice/unlock-speech";
import { useSpeechSupport } from "../voice/use-speech-support";
import { ComposerBar } from "./composer-bar";
import { ComposerButton } from "./composer-button";
import { focusComposer, setComposerField, startEdit } from "./composer-focus";
import { ComposerImages } from "./composer-images";
import { FeedbackChips } from "./feedback-chips";
import { getComposerState } from "./get-composer-state";
import { joinText } from "./join-text";
import { MentionList } from "./mention-list";
import { MoreControl } from "./more-control";
import type { MoreAction } from "./more-menu";
import { useComposerHeight } from "./use-composer-height";
import { useCrewMentions } from "./use-crew-mentions";
import { useDictation } from "./use-dictation";
import { useDraft } from "./use-draft";
import { useEditLast } from "./use-edit-last";
import { useFileDrop } from "./use-file-drop";
import { IMAGE_TYPES, useImageAttachments } from "./use-image-attachments";

const keepFocus = (event: React.MouseEvent) => event.preventDefault();

const endMode = () => useComposerUi.setState({ mode: { type: "new" } });

/** Floats over the messages. What is answered, edited or attached opens inside of its field. */
export function Composer({ userId }: { userId: string }) {
  const { send, edit, composing } = useConversationActions();
  const instanceId = useConversation((state) => state.instanceId);
  const mode = useComposerUi((state) => state.mode);
  const isPastingEmail = useComposerUi((state) => state.isPastingEmail);
  const editedId = mode.type === "edit" ? mode.messageId : null;
  const barTarget =
    mode.type === "reply"
      ? mode.target
      : mode.type === "edit"
        ? { messageId: mode.messageId, bubbleKey: "" }
        : null;

  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const photosRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const isTouch = useMediaQuery("(pointer: coarse)");
  useComposerHeight(rootRef);

  const {
    text: draft,
    change: setDraft,
    append: appendToDraft,
  } = useDraft(instanceId);
  useFirstMessage(userId, appendToDraft);
  const [caret, setCaret] = useState(0);
  const attachments = useImageAttachments();
  const { images, pendingCount } = attachments;
  const imageCount = images.length + pendingCount;

  // The draft and its photos wait underneath while another message is edited.
  const [editedText, setEditedText] = useState("");
  const [openedId, setOpenedId] = useState<string | null>(null);
  const savedText = useConversation(({ messages }) => {
    const message = messages.find(({ id }) => id === editedId);
    return message ? getBubbleText(message, { bubbleKey: "" }) : null;
  });
  if (openedId !== editedId) {
    setOpenedId(editedId);
    setEditedText(savedText ?? "");
  }
  const isTargetGone = useConversation(({ messages }) => {
    if (!barTarget) return false;
    const message = messages.find(({ id }) => id === barTarget.messageId);
    return message?.unsent !== null;
  });
  const hasDone = useConversation(({ messages }) => {
    if (!editedId) return false;
    const { done, uncertain } = getDoneInTurn(messages, editedId);
    return done.length + uncertain.length > 0;
  });

  const canUseSpeech = useSpeechSupport();
  const dictation = useDictation(appendToDraft);
  const { isListening, interim, cancel: cancelDictation } = dictation;

  const isEditing = editedId !== null;
  const text = isEditing ? editedText : draft;
  const setText = isEditing ? setEditedText : setDraft;
  const shown = isListening ? joinText(text, interim) : text;

  const mentions = useCrewMentions({
    text,
    caret,
    onPick: (start, end, mention) => {
      const position = start + mention.length;
      setText(text.slice(0, start) + mention + text.slice(end).trimStart());
      setCaret(position);
      requestAnimationFrame(() => {
        focusComposer();
        fieldRef.current?.setSelectionRange(position, position);
      });
    },
  });

  const hasText = shown.trim() !== "";
  const isTooLong = shown.length > MAX_MESSAGE_CHARS;
  const canSubmit =
    !isTooLong &&
    (isEditing
      ? hasText && shown.trim() !== savedText?.trim()
      : pendingCount === 0 && (hasText || images.length > 0));
  const state = getComposerState({
    isEditing,
    isReplying: mode.type === "reply",
    canSubmit,
    hasText,
    images: imageCount,
    isListening,
    canDictate: canUseSpeech,
    hasDone,
  });
  const problem = isTooLong
    ? `That's too long to send. Cut it to ${MAX_MESSAGE_CHARS} characters, from ${shown.length}.`
    : (attachments.problem ?? dictation.problem);

  const isDragging = useFileDrop((files) => {
    if (!isEditing) void attachments.addFiles(files);
  });

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [shown, state.inField]);

  useEffect(() => {
    setComposerField(fieldRef.current);
    // On touch this would bring the keyboard up over the thread.
    if (window.matchMedia("(pointer: fine)").matches) focusComposer();
    return () => setComposerField(null);
  }, []);

  useEffect(() => {
    if (!editedId) return;
    cancelDictation();
    const field = fieldRef.current;
    field?.setSelectionRange(field.value.length, field.value.length);
  }, [editedId, cancelDictation]);

  useEffect(() => {
    if (isTargetGone) endMode();
  }, [isTargetGone]);

  const change = (next: string, nextCaret = next.length) => {
    // Typing over the words being heard would add them twice.
    if (isListening) cancelDictation();
    setText(next);
    setCaret(nextCaret);
    if (next.trim()) composing();
  };

  const submitEdit = async (id: string) => {
    const next = shown.trim();
    endMode();
    try {
      await edit(id, next);
    } catch (error) {
      showActionToast({
        message: getRefusal(error) ?? "Your edit wasn't saved.",
        action: "Edit again",
        onAction: () => {
          startEdit(id);
          setOpenedId(id);
          setEditedText(next);
        },
      });
    }
  };

  const submit = () => {
    if (!canSubmit) return;
    if (editedId) {
      void submitEdit(editedId);
    } else {
      const { mode: current } = useComposerUi.getState();
      cancelDictation();
      send({
        text: shown.trim(),
        images: images.map(({ data, width, height }) => ({
          data,
          width,
          height,
        })),
        quote:
          current.type === "reply"
            ? {
                id: current.target.messageId,
                bubbleKey: current.target.bubbleKey,
                approvalId: current.target.approvalId,
              }
            : undefined,
      });
      setDraft("");
      attachments.clear();
      useComposerUi.setState({
        mode: { type: "new" },
        feedbackFor: null,
        isPastingEmail: false,
      });
    }
    setCaret(0);
    // Not on touch after dictating: the keyboard wasn't up, so it stays down.
    if (!isTouch || rootRef.current?.contains(document.activeElement)) {
      focusComposer();
    }
  };

  const editLast = useEditLast();

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing) return;
    const { key, shiftKey, altKey } = event;
    const hasCommand = event.metaKey || event.ctrlKey;
    if (!shiftKey && !hasCommand && mentions.handleKey(key)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (key === "Enter" && !shiftKey && !altKey && (hasCommand || !isTouch)) {
      event.preventDefault();
      submit();
    } else if (key === "Escape" && (isListening || mode.type !== "new")) {
      event.preventDefault();
      event.stopPropagation();
      if (isListening) dictation.stop();
      else endMode();
    } else if (key === "ArrowUp" && !shown && mode.type === "new") {
      if (editLast()) event.preventDefault();
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = [...event.clipboardData.files];
    // Office apps put a picture of the text on the clipboard next to the text.
    if (
      files.length === 0 ||
      isEditing ||
      event.clipboardData.getData("text/plain")
    ) {
      return;
    }
    event.preventDefault();
    void attachments.addFiles(files);
  };

  const handleFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    void attachments.addFiles([...(event.target.files ?? [])]);
    event.target.value = "";
  };

  const handleMore = (action: MoreAction) => {
    switch (action) {
      case "photos":
        photosRef.current?.click();
        return;
      case "camera":
        cameraRef.current?.click();
        return;
      case "talk":
        cancelDictation();
        unlockSpeech();
        useComposerUi.setState({ isVoiceOpen: true });
        return;
      case "mention": {
        const next = joinText(draft, "@");
        change(next);
        focusComposer();
        return;
      }
    }
  };

  const sendButton = (
    <ComposerButton
      key="send"
      label="Send"
      look="solid"
      disabled={!canSubmit}
      onMouseDown={keepFocus}
      onClick={submit}
      className="transition-[scale,opacity,background-color] starting:scale-75 starting:opacity-0"
    >
      <ArrowUp />
    </ComposerButton>
  );
  const micButton = (
    <ComposerButton
      key="mic"
      label="Dictate"
      onMouseDown={keepFocus}
      onClick={dictation.start}
    >
      <Mic />
    </ComposerButton>
  );

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label="New message"
      className="composer-fade pointer-events-none absolute inset-x-0 bottom-0 z-20"
    >
      <div className="mx-auto w-full max-w-[46rem] px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] group-data-[keyboard=open]/shell:pb-2 md:px-4 md:pb-[max(1rem,env(safe-area-inset-bottom))]">
        {problem && (
          <p
            role="alert"
            className="glass text-destructive text-detail rounded-field pointer-events-auto mb-2 w-fit px-4 py-2"
          >
            {problem}
          </p>
        )}
        {!isEditing && <FeedbackChips />}
        <div className="relative flex items-end gap-2">
          {mentions.isOpen && <MentionList id={listId} mentions={mentions} />}
          {state.leading === "plus" && (
            <MoreControl canTalk={canUseSpeech} onPick={handleMore} />
          )}
          <div
            className={cn(
              "glass rounded-field glass-focus @container pointer-events-auto relative min-w-0 flex-1 overflow-hidden",
              isDragging && !isEditing && "ring-signal ring-2",
            )}
          >
            {state.bar && barTarget && (
              <ComposerBar
                key={`${state.bar}-${barTarget.messageId}`}
                bar={state.bar}
                target={barTarget}
                onClose={() => {
                  endMode();
                  focusComposer();
                }}
              />
            )}
            {state.thumbnails > 0 && (
              <ComposerImages
                images={images}
                pendingCount={pendingCount}
                onRemove={attachments.remove}
              />
            )}
            <div className="flex items-end pr-1">
              <textarea
                ref={fieldRef}
                value={shown}
                onChange={({ target }) =>
                  change(target.value, target.selectionStart)
                }
                onSelect={({ currentTarget }) =>
                  setCaret(currentTarget.selectionStart)
                }
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder={
                  isDragging && !isEditing
                    ? "Drop photos to add them"
                    : isListening
                      ? "Listening…"
                      : isPastingEmail && !isEditing
                        ? "Paste an email here"
                        : "Message"
                }
                aria-label={isEditing ? "Edit message" : "Message"}
                aria-autocomplete="list"
                aria-controls={mentions.isOpen ? listId : undefined}
                aria-activedescendant={
                  mentions.isOpen && mentions.matches.length > 0
                    ? `${listId}-${mentions.activeIndex}`
                    : undefined
                }
                autoCapitalize="sentences"
                rows={1}
                className="text-bubble placeholder:text-muted-foreground block max-h-[8.125rem] min-w-0 flex-1 resize-none overscroll-contain bg-transparent py-2.5 pr-2 pl-[min(1rem,5vw)] outline-none pointer-fine:max-h-[12.25rem]"
              />
              {/* With large text, the words need the room more */}
              {state.inField === "mic" && (
                <div className="@max-[11rem]:hidden">{micButton}</div>
              )}
              {state.inField === "send" && (
                <div className="@max-[11rem]:hidden">{sendButton}</div>
              )}
              {state.trailing === "mic" && micButton}
              {(state.trailing === "send" ||
                state.trailing === "send_disabled") &&
                sendButton}
              {state.trailing === "done" && (
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={dictation.stop}
                  className="press bg-signal text-signal-foreground focus-visible:ring-ring text-row relative my-1 ml-1 h-9 shrink-0 rounded-full px-4 font-medium outline-none after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-offset-2 @max-[11rem]:px-3"
                >
                  Done
                </button>
              )}
              {(state.trailing === "save" ||
                state.trailing === "save_disabled") && (
                <ComposerButton
                  label="Save"
                  look="solid"
                  disabled={state.trailing === "save_disabled"}
                  onMouseDown={keepFocus}
                  onClick={submit}
                >
                  <Check />
                </ComposerButton>
              )}
            </div>
          </div>
        </div>
      </div>

      <input
        ref={photosRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        multiple
        hidden
        onChange={handleFiles}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={handleFiles}
      />
    </div>
  );
}
