"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { AccountPage } from "./account-page";

/** Instead of one of these pages, when the server couldn't make it. */
export function AccountPageError({ title }: { title: string }) {
  const router = useRouter();
  const [isTrying, startTrying] = useTransition();

  return (
    <AccountPage title={title}>
      <p className="text-muted-foreground -mt-2 mb-6">
        The problem is on our side. Try again in a minute.
      </p>
      <Button
        size="touch"
        aria-disabled={isTrying}
        onClick={() => {
          if (!isTrying) startTrying(() => router.refresh());
        }}
      >
        {isTrying && <Spinner />}
        Try again
      </Button>
    </AccountPage>
  );
}
