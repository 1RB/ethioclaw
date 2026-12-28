"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { trpc } from "~/clients/trpc";
import { getRefusal } from "~/clients/trpc/errors";
import {
  showActionToast,
  showUndoToast,
} from "~/components/core/toast-notifications";
import { useMediaQuery } from "~/components/core/use-media-query";
import { cn } from "~/lib/utils";
import { MAX_MESSAGE_CHARS } from "~/server/api/routers/conversation/send-message.schema";
import { useShell } from "../../shell/shell-context";
import { getBubbleText } from "../actions/get-bubble-text";
import { useFirstMessage } from "../thread/use-first-message";
import {
  keepRoomStill,
  letRoomGlide,
  settleThread,
} from "../store/thread-signals";
import { useComposerUi } from "../store/use-composer-ui";
import { getIsWaiting } from "../store/get-is-waiting";
import { useConversation } from "../store/use-conversation";
import { useConversationActions } from "../store/use-conversation-actions";
import { openVoice } from "../voice/open-voice";
import { useSpeechSupport } from "../voice/use-speech-support";
import { EditBar } from "./edit-bar";
import {
  endReply,
  focusComposer,
  setComposerPrefill,
  setComposerField,
  startEdit,
} from "./composer-focus";
import { ComposerStatus } from "./composer-status";
import { ComposerStrip } from "./composer-strip";
import { FeedbackChips } from "./feedback-chips";
import { FieldControls } from "./field-controls";
import { flyMessage, measureWords } from "./fly-message";
import { getComposerState } from "./get-composer-state";
import { isLongPaste } from "./is-long-paste";
import { joinText } from "./join-text";
import { MentionList } from "./mention-list";
import { MoreControl } from "./more-control";
import type { MoreAction } from "./more-menu";
import { replaceText } from "./replace-text";
import { sinkBehind } from "./sink-behind";
import { syncComposerHeight, useComposerHeight } from "./use-composer-height";
import { useCrewMentions } from "./use-crew-mentions";
import { useDictation } from "./use-dictation";
import { useDraft } from "./use-draft";
import { useEditLast } from "./use-edit-last";
import { useFieldLift } from "./use-field-lift";
import { LimitCard } from "./limit-card";
import { ReplyBubble } from "./reply-bubble";
import { useCloseWatcher } from "../actions/use-close-watcher";
import { useDailyLimit } from "../store/use-daily-limit";
import { useFieldShape } from "./use-field-shape";
import { useFileDrop } from "./use-file-drop";
import type { Attachment } from "./attachment-uploads";
import { getPastedFiles } from "./get-pasted-files";
import { useAttachments } from "./use-attachments";
import { usePastedTexts, type PastedText } from "./use-pasted-texts";
import { useSavedReply } from "./use-saved-reply";

/** iPhones turn their own format into one of these only if it isn't in the list. */
const PHOTO_TYPES = "image/png,image/jpeg,image/webp,image/gif,video/*";

/** Send takes the place of Save, so a second tap or Enter must not send. */
const LATE_PRESS_MS = 400;

interface OpenEdit {
  id: string;
  text: string;
  isChanged: boolean;
}

interface ComposerProps {
  userId: string;
  assistantName: string;
}

const endMode = () => useComposerUi.setState({ mode: { type: "new" } });

/** Floats over the messages. What is answered, edited or attached opens inside of its field. */
export function Composer({ userId, assistantName }: ComposerProps) {
  const { send, edit, stop, composing } = useConversationActions();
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

  const replyTarget = mode.type === "reply" ? mode.target : null;

  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const lidRef = useRef<HTMLSpanElement>(null);
  const aboveRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const editEndedAtRef = useRef(-Infinity);
  const openEditRef = useRef<OpenEdit | null>(null);
  const lastPastedRef = useRef<string | null>(null);
  const photosRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const barId = useId();
  const isTouch = useMediaQuery("(pointer: coarse)");
  useComposerHeight(rootRef);

  const {
    text: draft,
    change: setDraft,
    append: appendToDraft,
    prefill: prefillDraft,
    getLatest: getDraft,
  } = useDraft(instanceId);
  useFirstMessage(userId, appendToDraft);
  const [caret, setCaret] = useState(0);
  const attachments = useAttachments(instanceId);
  const { isUploading } = attachments;
  const pasted = usePastedTexts(instanceId);
  useSavedReply({
    instanceId,
    mode,
    draft,
    hasContent: () =>
      getDraft().trim() !== "" || pasted.hasAny() || attachments.hasAny(),
  });
  const stripCount = attachments.items.length + pasted.texts.length;

  // The draft and its files wait underneath while another message is edited.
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
  const isRunning = useConversation(({ run }) => run !== null);
  const isWaiting = useConversation(getIsWaiting);
  const canUseSpeech = useSpeechSupport();
  const [startedEmpty, setStartedEmpty] = useState(false);
  const dictation = useDictation(appendToDraft, ringRef);
  const {
    isListening,
    interim,
    cancel: cancelDictation,
    finish: finishDictation,
  } = dictation;

  const isEditing = editedId !== null;
  const text = isEditing ? editedText : draft;
  const setText = isEditing ? setEditedText : setDraft;
  const shown = isListening ? joinText(text, interim) : text;

  const mentions = useCrewMentions({
    text,
    caret,
    onPick: (start, end, mention) => {
      const rest = text.slice(end);
      const spaces = rest.length - rest.trimStart().length;
      const range = { start, end: end + spaces };
      if (replaceText(fieldRef.current, range, mention)) return;
      const position = start + mention.length;
      setText(text.slice(0, start) + mention + rest.trimStart());
      setCaret(position);
      requestAnimationFrame(() => {
        focusComposer();
        fieldRef.current?.setSelectionRange(position, position);
      });
    },
  });

  /** What would go out: the words, and below them what was pasted. */
  const outgoing = isEditing
    ? shown.trim()
    : [shown, ...pasted.texts.map((item) => item.text)]
        .map((part) => part.trim())
        .filter(Boolean)
        .join("\n\n");
  const isTooLong = outgoing.length > MAX_MESSAGE_CHARS;
  const isChanged = isEditing && outgoing !== savedText?.trim();
  const canSubmit =
    !isTooLong &&
    (isEditing
      ? outgoing !== "" && isChanged
      : !isUploading &&
        !attachments.hasFailed &&
        (outgoing !== "" || attachments.items.length > 0));
  const hasStrip = !isEditing && stripCount > 0;
  const state = getComposerState({
    isEditing,
    isReplying: replyTarget !== null,
    isListening,
    startedEmpty,
    canDictate: canUseSpeech,
    hasStrip,
    isEmpty: outgoing === "" && !hasStrip,
    isWaiting,
    isRunning,
  });
  const problem = isTooLong
    ? `That's too long to send. Cut it to ${MAX_MESSAGE_CHARS} characters.`
    : (attachments.problem ?? dictation.problem);

  const isDragging = useFileDrop(({ files, hasFolder }) => {
    if (isEditing || isClosed) return;
    attachments.add(files, { isPhoto: false });
    if (hasFolder) {
      attachments.setProblem(
        "A folder can't be added. Add its files, or a zip of it.",
      );
    }
    letRoomGlide();
  });

  const above = `${isEditing} ${hasStrip}`;
  useFieldShape({
    boxRef,
    rowRef,
    fieldRef,
    text: shown,
    subject: editedId ?? "",
    above,
    followsEnd: isListening,
  });
  const noteKey = useFieldLift({ boxRef, lidRef, above });

  // Nobody types these, so the thread may make room for them gently
  useLayoutEffect(() => {
    if (isListening) letRoomGlide();
  }, [isListening, shown]);

  useEffect(() => {
    setComposerField(fieldRef.current);
    // On touch this would bring the keyboard up over the thread.
    if (window.matchMedia("(pointer: fine)").matches) focusComposer();
    return () => setComposerField(null);
  }, []);

  // A run can use up the rest of the day, which only the server knows
  const utils = trpc.useUtils();
  const wasRunningRef = useRef(false);
  useEffect(() => {
    if (wasRunningRef.current && !isRunning) {
      void utils.trustclaw.getTodayUsage.invalidate();
    }
    wasRunningRef.current = isRunning;
  }, [isRunning, utils]);

  // What is under way ends first, and can still be stopped
  const reachedLimit = useDailyLimit();
  const limit = isRunning || isWaiting ? null : reachedLimit;
  const isClosed = limit !== null;
  useEffect(() => {
    if (isClosed) finishDictation();
  }, [isClosed, finishDictation]);

  // The thread may have something new by the time it shows again. An unfinished
  // reply or edit waits for the field to come back.
  const { isThreadCovered } = useShell();
  const isVoiceOpen = useComposerUi((state) => state.isVoiceOpen);
  const isAway = isThreadCovered || isVoiceOpen || isClosed;
  useEffect(() => {
    const { mode: current } = useComposerUi.getState();
    if (!isAway || current.type !== "reply") return;
    useComposerUi.setState({ mode: { ...current, isPeeking: true } });
  }, [isAway]);

  useEffect(() => {
    setComposerPrefill(prefillDraft);
    return () => setComposerPrefill(null);
  }, [prefillDraft]);

  // From wherever the focus is, unless something else is open
  const canEndReply = replyTarget !== null && !isAway;
  useEffect(() => {
    if (!canEndReply) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const { activeElement, body } = document;
      const isHere =
        activeElement === body ||
        rootRef.current?.parentElement?.contains(activeElement);
      if (!isHere) return;
      // Or a door beside it would close as well
      event.preventDefault();
      endReply();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [canEndReply]);

  // Android's Back. Escape is taken care of above
  useCloseWatcher(canEndReply && isTouch, endReply);

  // Both would listen to the same microphone
  useEffect(() => {
    if (isVoiceOpen) finishDictation();
  }, [isVoiceOpen, finishDictation]);

  useEffect(() => {
    if (!editedId) return;
    finishDictation();
    showEnd();
  }, [editedId, finishDictation]);

  useEffect(() => {
    if (!isTargetGone) return;
    const open = openEditRef.current;
    openEditRef.current = null;
    if (open) editEndedAtRef.current = performance.now();
    if (open?.isChanged) {
      showActionToast({
        message: "That message was deleted.",
        action: "Keep my text",
        onAction: () => appendToDraft(open.text),
      });
    }
    endMode();
  }, [isTargetGone, appendToDraft]);

  // Before the next one, which notes what is open now
  useEffect(() => {
    const open = openEditRef.current;
    if (!open || open.id === editedId) return;
    openEditRef.current = null;
    editEndedAtRef.current = performance.now();
    if (open.isChanged) offerUndo(open);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when another one is open
  }, [editedId]);

  useEffect(() => {
    if (!editedId || isTargetGone) return;
    openEditRef.current = { id: editedId, text: shown, isChanged };
  });

  const showEnd = () => {
    const field = fieldRef.current;
    if (!field) return;
    field.setSelectionRange(field.value.length, field.value.length);
    field.scrollTop = field.scrollHeight;
  };

  const change = (next: string, nextCaret = next.length) => {
    // Typing over the words being heard would add them twice.
    if (isListening) cancelDictation();
    editEndedAtRef.current = -Infinity;
    lastPastedRef.current = null;
    keepRoomStill();
    setText(next);
    setCaret(nextCaret);
    if (next.trim()) composing();
  };

  const offerUndo = ({ id, text: discarded }: OpenEdit) => {
    showUndoToast({
      message: "Changes discarded",
      onUndo: () => editAgain(id, discarded),
      isAtTop: true,
    });
  };

  const editAgain = (id: string, next: string) => {
    const open = openEditRef.current;
    if (open?.isChanged && open.text !== next) offerUndo(open);
    openEditRef.current = { id, text: next, isChanged: true };
    startEdit(id);
    setOpenedId(id);
    setEditedText(next);
  };

  const submitEdit = async (id: string) => {
    const next = shown.trim();
    editEndedAtRef.current = performance.now();
    openEditRef.current = null;
    endMode();
    try {
      await edit(id, next);
    } catch (error) {
      showActionToast({
        message: getRefusal(error) ?? "Your edit wasn't saved.",
        action: "Edit again",
        onAction: () => editAgain(id, next),
      });
    }
  };

  /** For what is about to go from above the words. */
  const sinkAbove = () => {
    if (aboveRef.current && rootRef.current) {
      sinkBehind(aboveRef.current, rootRef.current);
    }
  };

  const submit = () => {
    if (!canSubmit) return;
    if (editedId) {
      void submitEdit(editedId);
    } else {
      if (performance.now() - editEndedAtRef.current < LATE_PRESS_MS) return;
      const { mode: current } = useComposerUi.getState();
      const isOnlyWords =
        !isListening &&
        !hasStrip &&
        current.type !== "edit" &&
        fieldRef.current;
      const words = isOnlyWords ? measureWords(isOnlyWords) : null;
      sinkAbove();
      cancelDictation();
      let id = "";
      // The message, the empty field and the thread in one drawing, so that all
      // of it can be one movement
      flushSync(() => {
        id = send({
          text: outgoing,
          files: attachments.items.flatMap(({ file }) => (file ? [file] : [])),
          quote:
            current.type === "reply"
              ? {
                  id: current.target.messageId,
                  bubbleKey: current.target.bubbleKey,
                  approvalId: current.target.approvalId,
                  fileId: current.target.fileId,
                }
              : undefined,
        });
        setDraft("");
        attachments.clear();
        pasted.clear();
        lastPastedRef.current = null;
        dictation.clearProblem();
        useComposerUi.setState({
          mode: { type: "new" },
          feedbackFor: null,
          isPastingEmail: false,
        });
      });
      letRoomGlide();
      if (rootRef.current) syncComposerHeight(rootRef.current);
      settleThread();
      if (words) flyMessage(id, words, boxRef.current);
    }
    setCaret(0);
    // Not on touch after dictating: the keyboard wasn't up, so it stays down.
    if (!isTouch || rootRef.current?.contains(document.activeElement)) {
      focusComposer();
    }
  };

  const editLast = useEditLast();

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    noteKey();
    keepRoomStill();
    // Escape for the menu of the +, which leaves the focus here
    if (event.defaultPrevented) return;
    // Safari ends a Japanese or Chinese word before the Enter that confirmed it
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    const { key, shiftKey, altKey } = event;
    const hasCommand = event.metaKey || event.ctrlKey;
    if (!shiftKey && !hasCommand && mentions.handleKey(key)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const pastedId = lastPastedRef.current;
    if (key.toLowerCase() === "z" && hasCommand && !shiftKey && !isEditing) {
      // The browser doesn't know about the card, and would undo their words
      if (!pasted.texts.some(({ id }) => id === pastedId)) return;
      event.preventDefault();
      lastPastedRef.current = null;
      if (pastedId) removePasted(pastedId);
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
    if (isEditing) return;
    const files = getPastedFiles(event.clipboardData);
    if (files.length > 0) {
      event.preventDefault();
      letRoomGlide();
      attachments.add(files, { isPhoto: true });
      return;
    }
    const pastedText = event.clipboardData.getData("text/plain");
    if (pastedText) {
      const { selectionStart, selectionEnd, value } = event.currentTarget;
      const isBeside =
        selectionStart === selectionEnd &&
        (selectionStart === 0 || selectionEnd === value.length);
      // In the middle of their own words, it belongs right there
      if (!isBeside || !isLongPaste(pastedText, isPastingEmail)) return;
      event.preventDefault();
      if (isListening) finishDictation();
      lastPastedRef.current = pasted.add(pastedText);
      composing();
    }
  };

  const handleFiles = (
    { target }: React.ChangeEvent<HTMLInputElement>,
    isPhoto: boolean,
  ) => {
    letRoomGlide();
    attachments.add([...(target.files ?? [])], { isPhoto });
    target.value = "";
  };

  const handleMore = (action: MoreAction) => {
    switch (action) {
      case "photos":
        photosRef.current?.click();
        return;
      case "camera":
        cameraRef.current?.click();
        return;
      case "files":
        filesRef.current?.click();
        return;
      case "talk":
        openVoice();
        return;
      case "mention": {
        const next = joinText(shown, "@");
        change(next);
        focusComposer();
        requestAnimationFrame(showEnd);
        return;
      }
    }
  };

  const editPasted = ({ id, text: long }: PastedText) => {
    if (stripCount === 1) sinkAbove();
    pasted.remove(id);
    // Not as if typed: undo would take the text out again, with no card left
    change([shown.trimEnd(), long].filter(Boolean).join("\n\n"));
    focusComposer();
    letRoomGlide();
    requestAnimationFrame(showEnd);
  };

  const removePasted = (id: string) => {
    showUndoToast({
      message: "Pasted text removed",
      onUndo: pasted.remove(id),
      isAtTop: true,
    });
  };

  const removeAttachment = ({ id, name }: Attachment) => {
    const removed = attachments.remove(id);
    if (!removed) return;
    showUndoToast({
      message: `${name} removed`,
      onUndo: removed.undo,
      onExpire: removed.forget,
      isAtTop: true,
    });
  };

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label="New message"
      className="composer-fade pointer-events-none absolute inset-x-0 bottom-0 z-20"
    >
      <div className="mx-auto w-full max-w-[46rem] px-3 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] group-data-[keyboard=open]/shell:pb-2 md:px-4 md:pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="relative">
          {mode.type === "reply" && !isClosed && (
            <ReplyBubble
              target={mode.target}
              isPeeking={mode.isPeeking}
              assistantName={assistantName}
              id={barId}
            />
          )}
          {problem && !isClosed && (
            <p className="glass text-destructive text-detail rounded-field pointer-events-auto mb-2 w-fit px-4 py-2">
              <span role="alert">{problem}</span>
              {/* Outside, or a screen reader would start over with every key */}
              {isTooLong && ` It has ${outgoing.length} now.`}
            </p>
          )}
          {!isEditing && !replyTarget && !isClosed && <FeedbackChips />}
          {limit && (
            <LimitCard
              limit={limit}
              hasDraft={draft.trim() !== "" || stripCount > 0}
              isUploading={isUploading}
            />
          )}
          {/* It only steps aside, so that no word or file in it gets lost */}
          <div className={cn("relative", isClosed && "hidden")}>
            {mentions.isOpen && <MentionList id={listId} mentions={mentions} />}
            <div
              ref={boxRef}
              data-listening={isListening || undefined}
              className={cn(
                "group/field glass rounded-field glass-focus @container pointer-events-auto relative overflow-hidden",
                isDragging && !isEditing && "ring-signal ring-2",
              )}
            >
              {/* The upper edge, for as long as it is on its way */}
              <span
                ref={lidRef}
                aria-hidden
                className="rounded-t-field pointer-events-none absolute inset-x-0 top-0 z-10 h-5.5 border border-b-0 opacity-0"
              />
              {/* Sideways above a keyboard there is only so much room */}
              <div
                ref={aboveRef}
                className="max-h-[calc(var(--shell-height,100dvh)-4rem)] overflow-x-hidden overflow-y-auto overscroll-contain"
              >
                {editedId && (
                  <EditBar
                    key={editedId}
                    messageId={editedId}
                    id={barId}
                    onClose={() => {
                      if (!hasStrip) sinkAbove();
                      endMode();
                      focusComposer();
                    }}
                  />
                )}
                {hasStrip && (
                  <ComposerStrip
                    attachments={attachments.items}
                    pasted={pasted.texts}
                    onRetry={attachments.retry}
                    onRemove={(attachment) => {
                      if (stripCount === 1) sinkAbove();
                      removeAttachment(attachment);
                    }}
                    onRemovePasted={(id) => {
                      if (stripCount === 1) sinkAbove();
                      removePasted(id);
                    }}
                    onEditPasted={editPasted}
                  />
                )}
              </div>
              <div
                ref={rowRef}
                // The empty part belongs to the words, too
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) {
                    event.preventDefault();
                  }
                }}
                onClick={(event) => {
                  if (event.target === event.currentTarget) focusComposer();
                }}
                className="grid cursor-text grid-cols-[auto_minmax(0,1fr)_auto] items-end"
              >
                <MoreControl
                  isDisabled={!state.canAdd}
                  canTalk={canUseSpeech}
                  onPick={handleMore}
                />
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
                      ? "Drop files to add them"
                      : isListening
                        ? "Listening…"
                        : hasStrip
                          ? "Add a message"
                          : isPastingEmail && !isEditing
                            ? "Paste an email here"
                            : replyTarget
                              ? "Reply to message"
                              : "Message"
                  }
                  aria-label={isEditing ? "Edit message" : "Message"}
                  aria-describedby={state.bar ? barId : undefined}
                  aria-autocomplete="list"
                  aria-controls={mentions.isOpen ? listId : undefined}
                  aria-activedescendant={
                    mentions.isOpen && mentions.matches.length > 0
                      ? `${listId}-${mentions.activeIndex}`
                      : undefined
                  }
                  autoCapitalize="sentences"
                  rows={1}
                  className="text-bubble placeholder:text-muted-foreground col-start-2 row-start-1 block max-h-[clamp(2.75rem,calc(var(--shell-height,100dvh)*0.34-var(--above,0px)/2),12.25rem)] min-w-0 resize-none overscroll-contain bg-transparent mask-[linear-gradient(transparent,black_0.625rem)] py-3 pr-2 pl-1.5 outline-none group-data-long/field:col-span-3 group-data-long/field:col-start-1 group-data-long/field:px-4 group-data-long/field:pt-3.5 group-data-long/field:pb-1 placeholder:whitespace-nowrap placeholder:transition-colors placeholder:duration-120 group-data-leaving/field:placeholder:text-transparent group-data-leaving/field:placeholder:transition-none"
                />
                <FieldControls
                  state={state}
                  canSubmit={canSubmit}
                  ringRef={ringRef}
                  onMic={() => {
                    if (isListening) return dictation.stop();
                    setStartedEmpty(state.end === "mic");
                    dictation.start();
                  }}
                  onStop={() => void stop()}
                  onSubmit={submit}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <ComposerStatus
        isListening={isListening}
        fileCount={attachments.items.filter(({ file }) => file !== null).length}
        pendingCount={
          attachments.items.filter(
            ({ state }) => state === "preparing" || state === "uploading",
          ).length
        }
        pastedCount={pasted.texts.length}
        addedCount={pasted.addedCount}
      />

      <input
        ref={photosRef}
        type="file"
        accept={PHOTO_TYPES}
        multiple
        hidden
        onChange={(event) => handleFiles(event, true)}
      />
      <input
        ref={filesRef}
        type="file"
        multiple
        hidden
        onChange={(event) => handleFiles(event, false)}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(event) => handleFiles(event, true)}
      />
    </div>
  );
}
