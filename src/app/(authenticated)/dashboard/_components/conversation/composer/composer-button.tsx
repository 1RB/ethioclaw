import type { ComponentProps } from "react";
import { cn } from "~/lib/utils";

const LOOKS = {
  quiet: "text-muted-foreground hover:bg-accent hover:text-foreground",
  solid:
    "bg-primary text-primary-foreground not-aria-disabled:hover:bg-primary/90 aria-disabled:bg-accent aria-disabled:text-muted-foreground forced-colors:aria-disabled:text-[GrayText]",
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
        "press focus-visible:ring-ring relative my-1 flex size-9 shrink-0 items-center justify-center rounded-full outline-none after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-offset-2 [&_svg]:size-5",
        LOOKS[look],
        className,
      )}
      {...props}
    />
  );
}
