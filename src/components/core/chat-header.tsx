import type { ReactNode } from "react";
import { cn } from "~/lib/utils";
import { ActingFace } from "./cat/acting-face";
import type { CatCue } from "./cat/cat-act";

/** The shapes that float over the messages. */
export const HEADER_CAPSULE =
  "glass pointer-events-auto flex h-12 min-w-0 max-w-full items-center gap-2 rounded-full py-1 pr-4 pl-1 text-left max-[22.5rem]:gap-1.5 max-[22.5rem]:pr-2.5 md:gap-2.5 md:pr-5";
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
      <div className="mx-auto flex h-15 w-full max-w-[46rem] items-center justify-between gap-2 px-2 md:px-4 lg:max-w-none lg:px-5">
        {children}
        {actions && <div className={ACTIONS}>{actions}</div>}
      </div>
    </header>
  );
}

const RESTING: CatCue = { act: null, afterMs: 0 };

interface ChatIdentityProps {
  name: string;
  status: string;
  isWorking?: boolean;
  cue?: CatCue;
}

/** Who this is and what it is doing. */
export function ChatIdentity({
  name,
  status,
  isWorking,
  cue = RESTING,
}: ChatIdentityProps) {
  return (
    <>
      <ActingFace cue={cue} isWorking={isWorking} />
      <span className="min-w-0">
        <span className="block truncate text-base/5 font-semibold">{name}</span>
        <span className="text-detail text-muted-foreground block truncate">
          {status}
        </span>
      </span>
    </>
  );
}
