import type { LucideIcon } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { cn } from "~/lib/utils";

/** For the link or the button around a `SidebarLabel`. */
export const SIDEBAR_ITEM =
  "text-row text-muted-foreground hover:bg-(--air-bubble)/60 hover:text-foreground aria-[current=page]:bg-(--air-bubble) aria-[current=page]:text-foreground aria-[current=page]:shadow-[0_4px_12px_-6px_var(--air-shadow)] focus-visible:ring-ring rounded-full relative flex h-11 w-full items-center gap-3 px-3 text-left whitespace-nowrap transition-colors duration-100 outline-none focus-visible:ring-2 aria-[current=page]:font-medium disabled:opacity-60";

interface SidebarItemProps {
  label: string;
  /** Only icons show, also where there is room for more. */
  isSmall: boolean;
  /** The link or the button. */
  children: React.ReactElement;
}

/** Says what an icon stands for while the words are hidden. */
export function SidebarItem({ label, isSmall, children }: SidebarItemProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side="right"
        sideOffset={8}
        className={cn(!isSmall && "xl:hidden")}
      >
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

interface SidebarLabelProps {
  icon: LucideIcon;
  label: string;
  /** At the end of the row. */
  hint?: string;
  /** How many things wait there. */
  count?: number;
}

export function SidebarLabel({
  icon: Icon,
  label,
  hint,
  count = 0,
}: SidebarLabelProps) {
  return (
    <>
      <Icon aria-hidden className="size-5 shrink-0" />
      <span className="sr-only xl:group-not-data-small/side:not-sr-only">
        {label}
      </span>
      {count > 0 && (
        <span className="bg-signal text-signal-foreground text-label absolute top-1 right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 font-medium tabular-nums xl:group-not-data-small/side:static xl:group-not-data-small/side:ml-auto">
          {count}
          <span className="sr-only"> waiting for you</span>
        </span>
      )}
      {hint && (
        <kbd
          aria-hidden
          className="text-muted-foreground text-label ml-auto hidden font-sans xl:group-not-data-small/side:inline"
        >
          {hint}
        </kbd>
      )}
    </>
  );
}
