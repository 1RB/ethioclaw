"use client";

import { useRef, useState } from "react";
import { rememberTimezone } from "~/lib/timezone-cookie";
import type { AccountInput } from "./account-form.schema";
import type { AccountPanelMode } from "./account-panel-store";
import { requestAccount, type AccountError } from "./request-account";

/** Runs a sign-up or sign-in. It stays busy after success, while the page changes. */
export function useAccountRequest(onSuccess: (userId: string) => void) {
  const [isBusy, setIsBusy] = useState(false);
  /** The email of a sign-up that got no answer. */
  const uncertainRef = useRef<string>(undefined);
  const isAskingRef = useRef(false);

  const submit = async (
    mode: AccountPanelMode,
    input: AccountInput,
  ): Promise<AccountError | null> => {
    // A second Enter can come before the button is off
    if (isAskingRef.current) return null;
    isAskingRef.current = true;
    setIsBusy(true);
    // Not afterwards: an answer that gets lost can still have made the account
    rememberTimezone();
    const wasUncertain = uncertainRef.current === input.login;
    const result = await requestAccount(mode, input, wasUncertain);
    isAskingRef.current = false;
    if (result.type === "done") {
      onSuccess(result.userId);
      return null;
    }
    setIsBusy(false);
    const { error } = result;
    if (mode === "register" && error.isUncertain) {
      uncertainRef.current = input.login;
    }
    return error;
  };

  return { isBusy, submit, reset: () => setIsBusy(false) };
}
