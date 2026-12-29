"use client";

import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { useLogOut } from "../../_components/shell/use-log-out";

export function LogOutRow({ accountLabel }: { accountLabel: string }) {
  const { isPending, logOut } = useLogOut();

  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-row min-w-0 truncate font-medium" title={accountLabel}>
        {accountLabel}
      </p>
      <Button
        variant="outline"
        size="fit"
        disabled={isPending}
        onClick={() => void logOut()}
      >
        {isPending && <Spinner />}
        Log out
      </Button>
    </div>
  );
}
