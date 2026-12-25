import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { cn } from "~/lib/utils";
import { HelloMark } from "./hello-mark";
import type { useHello } from "./use-hello";

interface HelloSignInProps {
  hello: ReturnType<typeof useHello>;
  isDisabled: boolean;
  onStart: () => void;
}

/**
 * One button for a new account and for signing in. It is above the fields, or
 * below them where the keyboard leaves room for little more than those.
 */
export function HelloSignIn({ hello, isDisabled, onStart }: HelloSignInProps) {
  const { isShown, isOpening, error } = hello;
  if (!isShown) return null;
  return (
    <div className="mb-3 shrink-0 group-data-short/panel:order-last group-data-short/panel:mt-2 group-data-short/panel:mb-0">
      <Button
        type="button"
        variant="outline"
        size="touch"
        disabled={isDisabled || isOpening}
        onClick={onStart}
        className={cn(
          "h-12 w-full gap-2.5 shadow-none",
          isOpening && "disabled:opacity-100",
        )}
      >
        {isOpening ? <Spinner className="size-5" /> : <HelloMark />}
        {isOpening ? "Opening hello" : "Continue with hello"}
      </Button>
      {error && (
        <p role="alert" className="text-destructive mt-2 text-sm">
          {error}
        </p>
      )}
      <div
        aria-hidden
        className="text-muted-foreground text-detail before:bg-border after:bg-border mt-3 flex items-center gap-3 group-data-short/panel:hidden before:h-px before:flex-1 after:h-px after:flex-1"
      >
        or use your email
      </div>
    </div>
  );
}
