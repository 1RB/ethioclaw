import type { LucideIcon } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { cn } from "~/lib/utils";

/** For the link or the button around a `SidebarLabel`. */
export const SIDEBAR_ITEM =
  "text-row text-muted-foreground hover:bg-sidebar-accent hover:text-foreground aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-foreground focus-visible:ring-ring rounded-control relative flex h-10 w-full items-center gap-3 px-3 text-left whitespace-nowrap transition-colors duration-100 outline-none after:absolute after:inset-x-0 after:-inset-y-0.5 focus-visible:ring-2 aria-[current=page]:font-medium disabled:opacity-60";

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
}

export function SidebarLabel({ icon: Icon, label, hint }: SidebarLabelProps) {
  return (
    <>
      <Icon aria-hidden className="size-5 shrink-0" />
      <span className="sr-only xl:group-not-data-small/side:not-sr-only">
        {label}
      </span>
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
