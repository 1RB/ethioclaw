import { Button } from "~/components/ui/button";

interface ShowMoreButtonProps {
  /** How many there are besides those that always show. */
  hiddenCount: number;
  isExpanded: boolean;
  onToggle: () => void;
}

export function ShowMoreButton({
  hiddenCount,
  isExpanded,
  onToggle,
}: ShowMoreButtonProps) {
  return (
    <Button
      variant="ghost"
      size="fit"
      className="text-muted-foreground mt-1 -ml-3 px-3 font-normal"
      aria-expanded={isExpanded}
      onClick={onToggle}
    >
      {isExpanded ? "Show fewer" : `Show ${hiddenCount} more`}
    </Button>
  );
}
