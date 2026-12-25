"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { authClient } from "~/clients/auth/react";
import { isFirstMessageStale, SEND_FIRST_PARAM } from "~/lib/first-message";
import { rememberTimezone } from "~/lib/timezone-cookie";
import type { AccountPanelMode } from "./account-panel-store";
import { HELLO_FAILED, takeHelloError } from "./get-hello-error";
import { getRequestOptions, TOO_MANY } from "./request-limits";

interface HelloStart {
  /** Where to come back to if it doesn't work out. */
  mode: AccountPanelMode;
  /** The message they pressed Send for. Null if they only sign in. */
  messageId: string | null;
}

const subscribe = () => () => undefined;
/** Loading hello's page takes less. After that they may have stopped it. */
const LEAVE_MS = 10_000;

async function openHello({
  mode,
  messageId,
}: HelloStart): Promise<string | null> {
  try {
    // On success it leaves this page
    const { error } = await authClient.signIn.oauth2(
      {
        providerId: "hello",
        callbackURL: messageId
          ? `/dashboard?${SEND_FIRST_PARAM}=${messageId}`
          : "/dashboard",
        errorCallbackURL:
          mode === "register" ? "/login?mode=register" : "/login",
      },
      getRequestOptions(),
    );
    if (!error) return null;
    return error.status === 429 ? TOO_MANY : HELLO_FAILED;
  } catch {
    return HELLO_FAILED;
  }
}

/**
 * Signing in with hello, which happens on its own page and leads back here. Only
 * at `origin`, since that is the one address hello leads back to.
 */
export function useHello(origin: string | null) {
  const isShown = useSyncExternalStore(
    subscribe,
    () => window.location.origin === origin,
    () => origin !== null,
  );
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [isOpening, setIsOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const message = takeHelloError();
    if (message) setError(message);
    // Back from hello, the browser may show this page just as they left it
    const handleShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      // What it still shows was sent since, perhaps by someone else
      if (isFirstMessageStale()) window.location.reload();
      else setIsOpening(false);
    };
    window.addEventListener("pageshow", handleShow);
    return () => {
      window.removeEventListener("pageshow", handleShow);
      clearTimeout(timerRef.current);
    };
  }, []);

  const start = async (options: HelloStart) => {
    setIsOpening(true);
    setError(null);
    rememberTimezone();
    const failure = await openHello(options);
    if (!failure) {
      timerRef.current = setTimeout(() => setIsOpening(false), LEAVE_MS);
      return;
    }
    setIsOpening(false);
    setError(failure);
  };

  return {
    isShown,
    isOpening,
    error,
    start,
    clearError: () => setError(null),
    /** For when nobody sees it. */
    reset: () => {
      setIsOpening(false);
      setError(null);
    },
  };
}
