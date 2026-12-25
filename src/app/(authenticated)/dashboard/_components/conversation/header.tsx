"use client";

import { ChevronRight, PanelRight, Search } from "lucide-react";
import { AgentMark } from "~/components/core/agent-mark";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { useShell } from "../shell/shell-context";
import { useComposerUi } from "./store/use-composer-ui";
import { useConversation } from "./store/use-conversation";

/** Who this is and what it is doing. It opens Info. */
export function Header({ assistantName }: { assistantName: string }) {
  const { isPaneOpen, openInfo, closePane } = useShell();
  const isOnline = useConversation((state) => state.isOnline);
  const label = useConversation(({ run }) => run?.label ?? null);
  const waiting = useConversation(({ pending }) => pending.length);
  const status = isOnline ? (label ?? "AI assistant") : "Offline";

  return (
    <header className="border-border pt-safe shrink-0 border-b">
      <div className="flex h-13 items-center gap-1 pr-2 pl-3 md:pl-4">
        <button
          type="button"
          onClick={openInfo}
          className="press focus-visible:ring-ring rounded-control flex h-11 min-w-0 items-center gap-2.5 pr-2 text-left outline-none [--press-scale:0.98] focus-visible:ring-2"
        >
          <span className="relative shrink-0">
            <AgentMark size={28} />
            {waiting > 0 && (
              <span className="bg-signal ring-background absolute -top-0.5 -right-0.5 size-2.5 rounded-full ring-2">
                <span className="sr-only">
                  {waiting === 1
                    ? "One thing waits for you."
                    : `${waiting} things wait for you.`}
                </span>
              </span>
            )}
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-0.5">
              <span className="truncate text-base/5 font-semibold">
                {assistantName}
              </span>
              <ChevronRight className="text-muted-foreground size-4 shrink-0" />
            </span>
            <span className="text-muted-foreground text-detail block truncate">
              {status}
            </span>
          </span>
        </button>
        <div className="ml-auto flex shrink-0 items-center">
          <Button
            variant="ghost"
            size="icon-touch"
            aria-label="Search messages"
            title="Search messages"
            onClick={() => useComposerUi.setState({ isSearchOpen: true })}
          >
            <Search />
          </Button>
          <Button
            variant="ghost"
            size="icon-touch"
            aria-label="Info"
            title="Info"
            aria-pressed={isPaneOpen}
            onClick={isPaneOpen ? closePane : openInfo}
            className={cn("max-lg:hidden", isPaneOpen && "bg-accent")}
          >
            <PanelRight />
          </Button>
        </div>
      </div>
    </header>
  );
}
