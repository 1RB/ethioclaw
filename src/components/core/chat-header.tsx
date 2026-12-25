import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "~/lib/utils";
import { AgentMark } from "./agent-mark";

/** The shapes that float over the messages. */
export const HEADER_CAPSULE =
  "glass pointer-events-auto flex h-11 min-w-0 max-w-full items-center gap-2 rounded-full py-1 pr-4 pl-1 text-left";
export const HEADER_BUTTON = "glass pointer-events-auto rounded-full";

interface ChatHeaderProps {
  /** At the end, in reach of the thumb. */
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * Floats over the messages, which fade out behind it. Whatever scrolls beneath
 * starts with `pt-chat-header`, which is as high as this.
 */
export function ChatHeader({ actions, className, children }: ChatHeaderProps) {
  return (
    <header
      className={cn(
        "chat-header-fade h-chat-header pt-safe pointer-events-none shrink-0",
        className,
      )}
    >
      <div className="grid h-15 grid-cols-[minmax(max-content,1fr)_minmax(0,auto)_minmax(max-content,1fr)] items-center gap-2 px-2 md:px-4">
        <span />
        {children}
        <div className="flex justify-end gap-2">{actions}</div>
      </div>
    </header>
  );
}

interface ChatIdentityProps {
  name: string;
  status: string;
  isWorking?: boolean;
  /** Whether it leads somewhere. */
  hasMore?: boolean;
  badge?: ReactNode;
}

/** Who this is and what it is doing. */
export function ChatIdentity({
  name,
  status,
  isWorking,
  hasMore,
  badge,
}: ChatIdentityProps) {
  return (
    <>
      <span className="bg-primary text-primary-foreground relative flex size-9 shrink-0 items-center justify-center rounded-full">
        <AgentMark size={20} working={isWorking} />
        {badge}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-0.5">
          <span className="truncate text-[0.9375rem]/4.5 font-semibold">
            {name}
          </span>
          {/* Its room is kept, so the name stays put once it does */}
          <ChevronRight
            className={cn(
              "text-muted-foreground -mr-1 size-3.5 shrink-0",
              !hasMore && "invisible",
            )}
          />
        </span>
        <span className="text-muted-foreground block truncate text-xs/3.5">
          {status}
        </span>
      </span>
    </>
  );
}
