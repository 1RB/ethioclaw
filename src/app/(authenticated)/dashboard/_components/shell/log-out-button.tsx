"use client";

import { LogOut } from "lucide-react";
import { Spinner } from "~/components/ui/spinner";
import { GroupedList } from "./grouped-list";
import { useLogOut } from "./use-log-out";

export function LogOutButton() {
  const { isPending, logOut } = useLogOut();

  return (
    <GroupedList>
      <li>
        <button
          type="button"
          disabled={isPending}
          onClick={() => void logOut()}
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
