import type { ComponentProps } from "react";
import { cn } from "~/lib/utils";

const LOOKS = {
  quiet: "text-muted-foreground hover:bg-accent hover:text-foreground",
  /** A pale icon. Its disc comes up behind it once there is something to do. */
  solid:
    "before:bg-primary text-primary-foreground aria-disabled:text-muted-foreground before:ease-spring-pop aria-disabled:before:ease-out isolate before:absolute before:inset-0 before:-z-10 before:rounded-full before:transition-[scale,opacity] before:duration-200 not-aria-disabled:hover:before:opacity-90 aria-disabled:before:scale-60 aria-disabled:before:opacity-0 aria-disabled:before:transition-opacity aria-disabled:before:duration-120 forced-colors:border forced-colors:aria-disabled:text-[GrayText]",
  strong: "bg-accent text-foreground hover:bg-accent/70 forced-colors:border",
  /** On, until it is pressed again. */
  live: "bg-signal text-signal-foreground forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
};

interface ComposerButtonProps extends ComponentProps<"button"> {
  label: string;
  look?: keyof typeof LOOKS;
}

/** 36px to look at, 44px to hit. */
export function ComposerButton({
  label,
  look = "quiet",
  className,
  ...props
}: ComposerButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "press focus-visible:ring-ring relative my-1.5 flex size-9 shrink-0 items-center justify-center rounded-full outline-none [--press-scale:0.92] after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-offset-2 [&_svg]:size-5",
        LOOKS[look],
        className,
      )}
      {...props}
    />
  );
}
