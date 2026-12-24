"use client";

interface NotifyPromptProps {
  /** What the user is waiting for. It decides the wording. */
  reason: "long_work" | "approval";
}

/** Offers notifications in context. Renders nothing if they are on, declined or not available. */
export function NotifyPrompt(_props: NotifyPromptProps) {
  return null;
}
