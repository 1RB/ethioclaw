"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowUp, AudioLines, ImagePlus, Mic, Square } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { cn } from "~/lib/utils";
import { unlockSpeech } from "../voice/unlock-speech";
import { useSpeechSupport } from "../voice/use-speech-support";
import { ComposerImages } from "./composer-images";
import { MentionList } from "./mention-list";
import { useCrewMentions } from "./use-crew-mentions";
import { useDictation } from "./use-dictation";
import {
  IMAGE_TYPES,
  type ImageAttachment,
  type ImageAttachments,
} from "./use-image-attachments";

const MAX_MESSAGE_LENGTH = 50_000;
const MAX_HEIGHT = 200;
const TOOL_BUTTON =
  "text-muted-foreground hover:text-foreground size-11 rounded-full md:size-9 [&_svg]:size-5";
const MAIN_BUTTON = "size-11 rounded-full md:size-9";

function joinText(before: string, after: string): string {
  const next = after.trim();
  if (!next) return before;
  return before && !/\s$/.test(before) ? `${before} ${next}` : before + next;
}

interface ComposerProps {
  busy: boolean;
  attachments: ImageAttachments;
  /** Returns false when it was not sent, so the draft is kept. */
  onSend: (text: string, images: ImageAttachment[]) => boolean;
  onStop: () => void;
  onOpenVoice: () => void;
}

export function Composer({
  busy,
  attachments,
  onSend,
  onStop,
  onOpenVoice,
}: ComposerProps) {
  const [text, setText] = useState("");
  const [caret, setCaret] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const canUseSpeech = useSpeechSupport();
  const dictation = useDictation((phrase) =>
    setText((current) => joinText(current, phrase)),
  );

  const mentions = useCrewMentions({
    text,
    caret,
    onPick: (start, end, mention) => {
      const position = start + mention.length;
      setText(text.slice(0, start) + mention + text.slice(end).trimStart());
      setCaret(position);
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
        textareaRef.current?.setSelectionRange(position, position);
      });
    },
  });

  const draft = joinText(text, dictation.interim);
  const { images } = attachments;
  const hasDraft = draft.trim().length > 0 || images.length > 0;
  const isTooLong = draft.length > MAX_MESSAGE_LENGTH;
  const canSend = hasDraft && !busy && !isTooLong;
  const problem = isTooLong
    ? `That's too long to send. Cut it to ${MAX_MESSAGE_LENGTH} characters, from ${draft.length}.`
    : (attachments.problem ?? dictation.problem);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_HEIGHT)}px`;
  }, [text]);

  const focusOnDesktop = () => {
    // On touch screens this would bring the keyboard up over the reply.
    if (window.matchMedia("(pointer: fine)").matches) {
      textareaRef.current?.focus();
    }
  };

  useEffect(focusOnDesktop, []);

  const handleSend = () => {
    if (!canSend) return;
    if (!onSend(draft, images)) return;
    dictation.cancel();
    setText("");
    setCaret(0);
    attachments.clear();
    focusOnDesktop();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (!e.shiftKey && mentions.handleKey(e.key)) {
      e.preventDefault();
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = [...e.clipboardData.files];
    // Office apps put a picture of the text on the clipboard next to the text.
    if (files.length === 0 || e.clipboardData.getData("text/plain")) return;
    e.preventDefault();
    void attachments.addFiles(files);
  };

  const handlePickFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    void attachments.addFiles([...(e.target.files ?? [])]);
    e.target.value = "";
  };

  const handleOpenVoice = () => {
    dictation.cancel();
    unlockSpeech();
    onOpenVoice();
  };

  return (
    <div className="mx-auto w-full max-w-[46rem] shrink-0 px-3 pb-3 md:px-6 md:pb-6">
      {problem && (
        <p role="alert" className="text-destructive px-2 pb-2 text-sm">
          {problem}
        </p>
      )}
      <div className="border-input bg-card focus-within:border-muted-foreground relative rounded-2xl border shadow-sm transition-colors">
        {mentions.isOpen && <MentionList id={listId} mentions={mentions} />}
        {images.length > 0 && (
          <ComposerImages images={images} onRemove={attachments.remove} />
        )}

        <Textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setCaret(e.target.selectionStart);
          }}
          onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder="Ask or assign anything"
          aria-label="Message"
          aria-autocomplete="list"
          aria-controls={mentions.isOpen ? listId : undefined}
          aria-activedescendant={
            mentions.isOpen && mentions.matches.length > 0
              ? `${listId}-${mentions.activeIndex}`
              : undefined
          }
          rows={1}
          className="max-h-[200px] min-h-12 resize-none rounded-2xl border-0 px-4 pt-3.5 pb-1 text-base leading-relaxed shadow-none focus-visible:ring-0 md:text-base dark:bg-transparent"
        />
        {dictation.isListening && (
          <p
            aria-live="polite"
            className="text-muted-foreground max-h-24 overflow-y-auto px-4 pb-1 text-sm"
          >
            {dictation.interim || "Listening…"}
          </p>
        )}

        <div className="flex items-center gap-1 p-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Attach images"
            title="Attach images"
            className={TOOL_BUTTON}
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus />
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept={IMAGE_TYPES.join(",")}
            multiple
            hidden
            onChange={handlePickFiles}
          />
          {canUseSpeech && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Dictate"
              title={dictation.isListening ? "Stop dictating" : "Dictate"}
              aria-pressed={dictation.isListening}
              className={cn(
                TOOL_BUTTON,
                dictation.isListening && "text-signal hover:text-signal",
              )}
              onClick={dictation.isListening ? dictation.stop : dictation.start}
            >
              <Mic />
            </Button>
          )}

          <div className="ml-auto flex items-center gap-1">
            {canUseSpeech && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Talk"
                title="Talk"
                className={TOOL_BUTTON}
                onClick={handleOpenVoice}
              >
                <AudioLines />
              </Button>
            )}
            {busy ? (
              <Button
                type="button"
                size="icon"
                aria-label="Stop"
                title="Stop"
                className={MAIN_BUTTON}
                onClick={onStop}
              >
                <Square className="size-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                type="button"
                size="icon"
                aria-label="Send"
                title="Send"
                className={MAIN_BUTTON}
                disabled={!canSend}
                onClick={handleSend}
              >
                <ArrowUp />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
