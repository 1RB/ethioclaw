import { cn } from "~/lib/utils";

interface FailureLineProps {
  text: string;
  /** Another number each time it failed, so that the same words are read out again. */
  count: number;
  /** It is being tried again, so nobody has to read it any more. */
  isPast: boolean;
}

/** What went wrong, right above the buttons that can put it right. */
export function FailureLine({ text, count, isPast }: FailureLineProps) {
  return (
    <p
      role="alert"
      className={cn(
        "text-row text-destructive w-full break-words transition-opacity duration-160",
        isPast && "opacity-50",
      )}
    >
      <span key={count}>{text}</span>
    </p>
  );
}
