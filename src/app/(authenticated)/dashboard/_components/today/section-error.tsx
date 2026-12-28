import { Button } from "~/components/ui/button";

interface SectionErrorProps {
  message: string;
  onRetry: () => void;
}

export function SectionError({ message, onRetry }: SectionErrorProps) {
  return (
    <div
      role="alert"
      className="text-row flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
    >
      <p className="text-muted-foreground">{message}</p>
      <Button variant="outline" size="touch" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
