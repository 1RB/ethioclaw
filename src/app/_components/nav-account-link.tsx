"use client";

import Link from "next/link";
import { openAccountPanel } from "~/components/account/account-panel-store";
import { useAccountPanel } from "~/components/account/use-account-panel";
import { Button } from "~/components/ui/button";
import { useIsSignedIn } from "./use-is-signed-in";

export function NavAccountLink() {
  useAccountPanel();
  const isSignedIn = useIsSignedIn();

  return (
    <Button asChild size="touch" className="text-row rounded-full px-5">
      {isSignedIn ? (
        <Link href="/dashboard">Open</Link>
      ) : (
        <Link
          href="/login"
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            openAccountPanel("sign_in");
          }}
        >
          Sign in
        </Link>
      )}
    </Button>
  );
}
