"use client";

import { useState } from "react";
import { flushSync } from "react-dom";

export type ForgotStep = "email" | "sent";

/**
 * Turns signing in into asking for a link, and back. `change` may move what it
 * is in along with the new height.
 */
export function useForgotPassword(
  change: (render: () => void) => void = (render) => render(),
) {
  const [step, setStep] = useState<ForgotStep | null>(null);
  /** What was typed last, here or for signing in. */
  const [login, setLogin] = useState("");
  const [focusOn, setFocusOn] = useState<"field" | "button">("field");

  /** Straight in the handler of a tap, or phones don't bring up the keyboard. */
  const start = (typed: string) => {
    // A username can't be written to
    const email = typed.includes("@") ? typed : "";
    const hasKeyboard = document.activeElement instanceof HTMLInputElement;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    change(() =>
      flushSync(() => {
        setLogin(typed);
        setFocusOn(email && isTouch && !hasKeyboard ? "button" : "field");
        setStep("email");
      }),
    );
  };

  return {
    step,
    login,
    email: login.includes("@") ? login : "",
    focusOn,
    setLogin,
    start,
    // It may have been closed while the answer was on its way
    finish: () =>
      change(() =>
        flushSync(() =>
          setStep((current) => (current === "email" ? "sent" : current)),
        ),
      ),
    back: () => change(() => flushSync(() => setStep(null))),
    /** For when nobody sees it. */
    close: () => setStep(null),
  };
}
