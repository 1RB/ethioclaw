"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "~/lib/utils";
import { SETTINGS_PATH } from "../../_components/shell/screens";
import { useShell } from "../../_components/shell/shell-context";
import type { SettingsPageInfo } from "./settings-pages";

interface SettingsNavItemProps {
  page: SettingsPageInfo;
  /** How it stands now. Only a phone shows it, since the page itself is away. */
  value?: string;
  isCurrent: boolean;
}

/** A row that leads to a page on phones, and changes the page beside it on wide screens. */
export function SettingsNavItem({
  page: { path, label, icon: Icon },
  value,
  isCurrent,
}: SettingsNavItemProps) {
  const { openPage } = useShell();

  return (
    <Link
      href={path}
      // Those with a loading state of their own don't need all of it ahead
      prefetch={path.startsWith(SETTINGS_PATH) || undefined}
      aria-current={isCurrent ? "page" : undefined}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        openPage(path);
      }}
      className={cn(
        "text-row focus-visible:ring-ring active:bg-accent flex min-h-13 items-center gap-3 px-4 transition-colors duration-100 outline-none focus-visible:ring-2 focus-visible:ring-inset",
        "lg:hover:bg-foreground/6 lg:rounded-control lg:min-h-11 lg:px-2.5 lg:pointer-fine:min-h-10",
        isCurrent && "lg:bg-foreground/9 lg:font-medium",
      )}
    >
      <Icon
        aria-hidden
        strokeWidth={1.75}
        className={cn(
          "text-muted-foreground size-5 shrink-0 lg:size-4.5",
          isCurrent && "lg:text-foreground",
        )}
      />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {value && (
        <span className="text-muted-foreground text-detail max-w-2/5 min-w-0 shrink-0 truncate tabular-nums lg:hidden">
          {value}
        </span>
      )}
      <ChevronRight
        aria-hidden
        className="text-muted-foreground/70 -mr-1 size-4 shrink-0 lg:hidden"
      />
    </Link>
  );
}
