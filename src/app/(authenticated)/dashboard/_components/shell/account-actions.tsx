"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { showErrorToast } from "~/components/core/toast-notifications";
import { ThemeToggle } from "~/components/core/theme-toggle";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { authClient } from "~/clients/auth/react";

async function signOut(): Promise<boolean> {
  try {
    const { error } = await authClient.signOut();
    return !error;
  } catch {
    return false;
  }
}

export function AccountActions() {
  const [isPending, setIsPending] = useState(false);

  const handleLogout = async () => {
    setIsPending(true);
    if (!(await signOut())) {
      setIsPending(false);
      showErrorToast("You're still logged in. Logging out failed, so try again.");
      return;
    }
    // A full page load instead of the router, on purpose: it drops the query
    // cache, waiting prompts and router cache, so the next person to log in here
    // never sees this account's data.
    window.location.assign("/login");
  };

  return (
    <div className="flex items-center justify-between">
      <Button
        variant="ghost"
        className="text-muted-foreground h-11 px-3 font-normal md:h-9"
        disabled={isPending}
        onClick={() => void handleLogout()}
      >
        {isPending ? <Spinner /> : <LogOut />}
        Log out
      </Button>
      <ThemeToggle />
    </div>
  );
}
