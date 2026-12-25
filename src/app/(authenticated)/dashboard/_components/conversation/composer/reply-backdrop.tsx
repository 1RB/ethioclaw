import { cn } from "~/lib/utils";

interface ReplyBackdropProps {
  isOpen: boolean;
  /** The menu dimmed the thread already, so it is there from the first frame. */
  isInstant: boolean;
  onClose: () => void;
}

/** Puts the thread out of focus while one message of it is answered. A tap ends that. */
export function ReplyBackdrop({
  isOpen,
  isInstant,
  onClose,
}: ReplyBackdropProps) {
  return (
    <button
      type="button"
      aria-label="Cancel reply"
      // Keeps the keyboard up
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClose}
      className={cn(
        "bg-focus focus-visible:ring-ring absolute inset-0 z-20 cursor-default touch-none transition-[opacity,visibility] duration-200 outline-none ring-inset focus-visible:ring-2 motion-reduce:transition-none",
        isOpen ? isInstant && "transition-none" : "invisible opacity-0",
      )}
    />
  );
}
