"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { openConversation } from "~/components/account/open-conversation";
import { useAccountRequest } from "~/components/account/use-account-request";
import { cancelFirstMessage } from "~/lib/first-message";
import type { ResetLink } from "../find-reset-link";
import { savePassword, type SavePasswordResult } from "./save-password";

/** Saves the password and signs in with it. Returns what went wrong. */
export function useNewPassword(link: ResetLink, onInvalidLink: () => void) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  /** Only signing in is left to do. */
  const [isSaved, setIsSaved] = useState(false);
  const isAskingRef = useRef(false);
  /** A try got no answer, so the password may be saved all the same. */
  const isUncertainRef = useRef(false);
  const signIn = useAccountRequest(() => openConversation(router));

  const save = async (password: string): Promise<string | null> => {
    const result: SavePasswordResult = isSaved
      ? { type: "saved" }
      : await savePassword(link.token, password);
    if (result.type === "error") {
      isUncertainRef.current ||= result.isUncertain;
      return result.message;
    }
    if (result.type === "invalid_link" && !isUncertainRef.current) {
      onInvalidLink();
      return null;
    }
    // Nobody pressed Send here
    cancelFirstMessage();
    const error = await signIn.submit("sign_in", {
      login: link.email,
      password,
    });
    if (!error) return null;
    if (result.type === "saved") {
      // Not to /login: it may be out of reach, or lead to someone else's
      // conversation if they are signed in here
      setIsSaved(true);
      return `Your new password is saved. ${error.message}`;
    }
    if (!error.isMismatch) return error.message;
    onInvalidLink();
    return null;
  };

  const submit = async (password: string): Promise<string | null> => {
    if (isAskingRef.current) return null;
    isAskingRef.current = true;
    setIsBusy(true);
    const message = await save(password);
    if (message) {
      isAskingRef.current = false;
      setIsBusy(false);
    }
    return message;
  };

  return { isBusy, isSaved, submit };
}
