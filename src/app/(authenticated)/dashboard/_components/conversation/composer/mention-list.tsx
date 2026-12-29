import { ArrowRight } from "lucide-react";
import { Skeleton } from "~/components/ui/skeleton";
import { cn } from "~/lib/utils";
import { useShell } from "../../shell/shell-context";
import type { useCrewMentions } from "./use-crew-mentions";

interface MentionListProps {
  id: string;
  mentions: ReturnType<typeof useCrewMentions>;
}

export function MentionList({ id, mentions }: MentionListProps) {
  const { openPage } = useShell();
  const { matches, activeIndex, isLoading, error, hasCrew, pick } = mentions;

  return (
    <div className="bg-popover text-popover-foreground rounded-panel shadow-overlay text-row pointer-events-auto absolute inset-x-0 bottom-[min(100%,calc(var(--shell-height,100dvh)-4.5rem))] z-10 mb-2 max-h-[max(3.5rem,min(16rem,calc(var(--shell-height,100dvh)-var(--composer,0px)-0.5rem)))] overflow-y-auto overscroll-contain p-1">
      {isLoading && (
        <div className="space-y-2 p-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-32" />
        </div>
      )}
      {error && !hasCrew && (
        <p className="text-muted-foreground p-3">
          Your crew couldn&apos;t be loaded.
        </p>
      )}
      {!isLoading && !error && !hasCrew && (
        <button
          type="button"
          onClick={() => openPage("/dashboard/crew")}
          className="hover:bg-accent focus-visible:ring-ring rounded-control flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left outline-none focus-visible:ring-2"
        >
          You have no crew yet. Add someone to hand work to.
          <ArrowRight className="size-4 shrink-0" />
        </button>
      )}
      {matches.length > 0 && (
        <>
          <p className="text-muted-foreground text-label px-3 pt-2 pb-1">
            Hand this to
          </p>
          <ul id={id} role="listbox" aria-label="Crew">
            {matches.map((member, i) => (
              <li
                key={member.id}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === activeIndex}
                // Keeps focus in the textarea
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(member.name)}
                className={cn(
                  "hover:bg-accent rounded-control flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2",
                  i === activeIndex && "bg-accent",
                )}
              >
                <span aria-hidden className="text-base">
                  {member.emoji}
                </span>
                <span className="font-medium">{member.name}</span>
                <span className="text-muted-foreground min-w-0 truncate">
                  {member.role}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
