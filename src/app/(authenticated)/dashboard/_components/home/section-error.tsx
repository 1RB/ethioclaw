import { Button } from "~/components/ui/button";

interface SectionErrorProps {
  message: string;
  onRetry: () => void;
}

export function SectionError({ message, onRetry }: SectionErrorProps) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <p className="text-muted-foreground">{message}</p>
      <Button variant="outline" className="h-11 md:h-9" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
