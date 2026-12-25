import type { ComponentProps } from "react";
import { cn } from "~/lib/utils";

interface ComposerButtonProps extends ComponentProps<"button"> {
  label: string;
  look?: "quiet" | "solid";
}

/** 40px to look at, 44px to hit. */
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
        "press focus-visible:ring-ring relative my-0.5 flex size-10 shrink-0 items-center justify-center rounded-full outline-none after:absolute after:-inset-0.5 focus-visible:ring-2 focus-visible:ring-offset-2 [&_svg]:size-5",
        look === "solid"
          ? "bg-primary text-primary-foreground hover:bg-primary/90 disabled:bg-accent disabled:text-muted-foreground"
          : "text-muted-foreground hover:bg-accent hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}
