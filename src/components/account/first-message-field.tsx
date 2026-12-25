"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp } from "lucide-react";
import { useHydrated } from "~/components/core/use-hydrated";
import { readFirstMessage, saveFirstMessage } from "~/lib/first-message";
import { cn } from "~/lib/utils";
import { MAX_MESSAGE_CHARS } from "~/server/api/routers/conversation/send-message.schema";
import { openAccountPanel } from "./account-panel-store";
import { useAccountPanel } from "./use-account-panel";

const SAVE_AFTER_MS = 300;

interface FirstMessageFieldProps {
  /** "large" for the hero of the landing page, "normal" where the composer stands. */
  size?: "normal" | "large";
  /** Stands where Send will be while there is nothing to send, and leads to the field. */
  invitation?: string;
  /** Focus it on arrival where there is a mouse. Never on touch. */
  shouldFocus?: boolean;
  /** Send leads to their conversation, where the text waits in the field. */
  isSignedIn?: boolean;
  className?: string;
}

/**
 * Where someone without an account writes their first message. It keeps the text
 * itself, and Send opens the account panel, which must happen inside the tap.
 * It has `data-long` once the text doesn't fit, for `className` to go by.
 */
export function FirstMessageField({
  size = "normal",
  invitation,
  shouldFocus = false,
  isSignedIn = false,
  className,
}: FirstMessageFieldProps) {
  useAccountPanel();
  const router = useRouter();
  const noticeId = useId();
  const fieldId = useId();
  const isHydrated = useHydrated();
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  /** How much text it took to run out of room at the large size. */
  const longFromRef = useRef(Infinity);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [hasText, setHasText] = useState(false);
  const isLarge = size === "large";
  const sendClass = cn(
    "press bg-primary text-primary-foreground hover:bg-primary/90 disabled:bg-accent disabled:text-muted-foreground focus-visible:ring-ring relative my-1.5 flex size-9 shrink-0 items-center justify-center rounded-full outline-none after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-offset-2 [&_svg]:size-5",
    isLarge && "my-1.5 size-11",
  );

  const fit = () => {
    const root = rootRef.current;
    const field = fieldRef.current;
    if (!root || !field) return;
    const { length } = field.value;
    root.toggleAttribute("data-long", length >= longFromRef.current);
    field.style.height = "auto";
    if (field.scrollHeight > field.clientHeight + 1) {
      longFromRef.current = Math.min(longFromRef.current, length);
      root.toggleAttribute("data-long", true);
    }
    field.style.height = `${field.scrollHeight}px`;
    setHasText(field.value.trim() !== "");
  };

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    // What was typed before this code arrived goes first. The field isn't
    // controlled, so React hasn't touched it.
    if (field.value) saveFirstMessage({ text: field.value });
    else field.value = readFirstMessage()?.text ?? "";
    fit();
    if (shouldFocus && window.matchMedia("(pointer: fine)").matches) {
      field.focus({ preventScroll: true });
    }
  }, [shouldFocus]);

  useEffect(() => {
    const flush = () => {
      if (timerRef.current === undefined) return;
      clearTimeout(timerRef.current);
      timerRef.current = undefined;
      saveFirstMessage({ text: fieldRef.current?.value ?? "" });
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      clearTimeout(timerRef.current);
    };
  }, []);

  const handleChange = () => {
    fit();
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = undefined;
      saveFirstMessage({ text: fieldRef.current?.value ?? "" });
    }, SAVE_AFTER_MS);
  };

  const submit = () => {
    const text = fieldRef.current?.value ?? "";
    if (!text.trim()) return;
    clearTimeout(timerRef.current);
    timerRef.current = undefined;
    saveFirstMessage({ text, start: null });
    if (isSignedIn) router.push("/dashboard");
    else openAccountPanel();
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    if (event.shiftKey || event.altKey) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    event.preventDefault();
    submit();
  };

  return (
    <div ref={rootRef} className={className}>
      {!isSignedIn && (
        <p id={noticeId} className="text-detail px-3 pb-2">
          <span className="inline-block">
            You&apos;ll make an account when you send.
          </span>{" "}
          <span className="inline-block">Just an email and a password.</span>
        </p>
      )}
      <div className="glass rounded-field glass-focus flex items-end pr-1.5">
        <textarea
          ref={fieldRef}
          id={fieldId}
          // With the words on the label, for whoever says them to get here
          aria-label={invitation ? `${invitation}, message` : "Message"}
          aria-describedby={isSignedIn ? undefined : noticeId}
          placeholder="Message"
          autoCapitalize="sentences"
          autoComplete="off"
          maxLength={MAX_MESSAGE_CHARS}
          rows={isLarge ? 2 : 1}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          className={cn(
            "placeholder:text-muted-foreground block max-h-[8.125rem] min-w-0 flex-1 resize-none overscroll-contain bg-transparent px-4 outline-none",
            isLarge ? "py-3.5 text-lg" : "text-bubble py-3",
          )}
        />
        {invitation !== undefined && !hasText ? (
          // Not a button, so that it works before this code has arrived
          <label
            data-send
            htmlFor={fieldId}
            className={cn(sendClass, "cursor-pointer")}
          >
            <span>{invitation}</span>
            <ArrowUp aria-hidden />
          </label>
        ) : (
          <button
            data-send
            type="button"
            aria-label="Send"
            disabled={!isHydrated || !hasText}
            onClick={submit}
            className={sendClass}
          >
            <ArrowUp />
          </button>
        )}
      </div>
    </div>
  );
}
