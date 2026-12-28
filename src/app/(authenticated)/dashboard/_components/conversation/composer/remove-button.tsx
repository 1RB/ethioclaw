import { X } from "lucide-react";
import { focusComposer } from "./composer-focus";

interface RemoveButtonProps {
  label: string;
  onRemove: () => void;
}

/** In the corner of what goes along with the words. */
export function RemoveButton({ label, onRemove }: RemoveButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      // Keeps the keyboard up
      onMouseDown={(event) => event.preventDefault()}
      onClick={(event) => {
        onRemove();
        // With the keyboard, the focus would be lost along with the button
        if (event.detail === 0) focusComposer();
      }}
      className="focus-visible:ring-ring focus-visible:rounded-control absolute top-0 right-0 flex size-11 items-start justify-end p-1 outline-none focus-visible:ring-2 focus-visible:ring-inset"
    >
      <span className="bg-muted-foreground text-background flex size-5 items-center justify-center rounded-full">
        <X className="size-3.5" />
      </span>
    </button>
  );
}
