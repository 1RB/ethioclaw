"use client";

import { useEffect, useState } from "react";
import { rememberTimezone } from "~/lib/timezone-cookie";

let pending: Promise<boolean> | null = null;

/** Loaded after the page works, because most visitors have no account. */
async function askServer(): Promise<boolean> {
  try {
    const { authClient } = await import("~/clients/auth/react");
    const { data } = await authClient.getSession();
    // The link to the app is loaded ahead, which can create their assistant
    if (data) rememberTimezone();
    return data !== null;
  } catch {
    return false;
  } finally {
    pending = null;
  }
}

/** Asked from the browser, so that the page itself is the same file for everyone. */
export function useIsSignedIn(): boolean {
  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    let isGone = false;
    pending ??= askServer();
    void pending.then((answer) => {
      if (!isGone) setIsSignedIn(answer);
    });
    return () => {
      isGone = true;
    };
  }, []);

  return isSignedIn;
}
