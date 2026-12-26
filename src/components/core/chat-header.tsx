import type { ReactNode } from "react";
import { cn } from "~/lib/utils";
import { AgentMark } from "./agent-mark";

/** The shapes that float over the messages. */
export const HEADER_CAPSULE =
  "glass pointer-events-auto flex h-12 min-w-0 max-w-full items-center gap-2.5 rounded-full py-1 pr-5 pl-1 text-left";
const ACTIONS =
  "glass pointer-events-auto flex h-12 shrink-0 items-center rounded-full px-0.5 empty:hidden";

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
      <div className="mx-auto flex h-15 w-full max-w-[46rem] items-center justify-between gap-2 px-2 md:px-4">
        {children}
        {actions && <div className={ACTIONS}>{actions}</div>}
      </div>
    </header>
  );
}

interface ChatIdentityProps {
  name: string;
  status: string;
  isWorking?: boolean;
  /** The status asks for something. */
  isUrgent?: boolean;
  badge?: ReactNode;
}

/** Who this is and what it is doing. */
export function ChatIdentity({
  name,
  status,
  isWorking,
  isUrgent,
  badge,
}: ChatIdentityProps) {
  return (
    <>
      <span className="bg-primary text-primary-foreground relative flex size-10 shrink-0 items-center justify-center rounded-full">
        <AgentMark size={22} working={isWorking} />
        {badge}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-base/5 font-semibold">{name}</span>
        <span
          className={cn(
            "text-detail block truncate",
            isUrgent ? "text-signal font-medium" : "text-muted-foreground",
          )}
        >
          {status}
        </span>
      </span>
    </>
  );
}
