"use client";

import { useState } from "react";
import { authClient } from "~/clients/auth/react";
import { showErrorToast } from "~/components/core/toast-notifications";
import { clearLocalConversation } from "../conversation/store/clear-local-conversation";
import { stopDevicePush } from "../notifications/stop-device-push";

async function signOut(): Promise<boolean> {
  try {
    const { error } = await authClient.signOut();
    return !error;
  } catch {
    return false;
  }
}

export function useLogOut() {
  const [isPending, setIsPending] = useState(false);

  const logOut = async () => {
    setIsPending(true);
    if (!(await signOut())) {
      setIsPending(false);
      showErrorToast(
        "You're still logged in. Logging out failed, so try again.",
      );
      return;
    }
    clearLocalConversation();
    await stopDevicePush();
    // A full page load instead of the router, on purpose: it drops the query
    // cache, the conversation and the router cache, so the next person to log in
    // here never sees this account's data.
    window.location.assign("/login");
  };

  return { isPending, logOut };
}
