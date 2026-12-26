"use client";

import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { useLogOut } from "../../_components/shell/use-log-out";

export function LogOutRow({ accountLabel }: { accountLabel: string }) {
  const { isPending, logOut } = useLogOut();

  return (
    <div className="flex min-h-13 items-center gap-3">
      <p className="min-w-0 flex-1 py-2">
        <span className="text-row block">Signed in</span>
        <span className="text-muted-foreground text-detail block truncate">
          {accountLabel}
        </span>
      </p>
      <Button
        variant="ghost"
        size="touch"
        disabled={isPending}
        className="-mr-4 rounded-full"
        onClick={() => void logOut()}
      >
        {isPending && <Spinner />}
        Log out
      </Button>
    </div>
  );
}
