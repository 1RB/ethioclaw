"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { authClient } from "~/clients/auth/react";
import { showErrorToast } from "~/components/core/toast-notifications";
import { Spinner } from "~/components/ui/spinner";
import { clearLocalConversation } from "../conversation/store/clear-local-conversation";
import { stopDevicePush } from "../notifications/stop-device-push";
import { GroupedList } from "./grouped-list";

async function signOut(): Promise<boolean> {
  try {
    const { error } = await authClient.signOut();
    return !error;
  } catch {
    return false;
  }
}

export function LogOutButton() {
  const [isPending, setIsPending] = useState(false);

  const handleLogout = async () => {
    setIsPending(true);
    if (!(await signOut())) {
      setIsPending(false);
      showErrorToast(
        "You're still logged in. Logging out failed, so try again.",
      );
      return;
    }
    await stopDevicePush();
    clearLocalConversation();
    // A full page load instead of the router, on purpose: it drops the query
    // cache, the conversation and the router cache, so the next person to log in
    // here never sees this account's data.
    window.location.assign("/login");
  };

  return (
    <GroupedList>
      <li>
        <button
          type="button"
          disabled={isPending}
          onClick={() => void handleLogout()}
          className="text-row hover:bg-accent active:bg-accent focus-visible:ring-ring flex min-h-13 w-full items-center gap-3 px-4 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset disabled:opacity-60"
        >
          {isPending ? (
            <Spinner className="size-5" />
          ) : (
            <LogOut aria-hidden className="text-muted-foreground size-5" />
          )}
          Log out
        </button>
      </li>
    </GroupedList>
  );
}
