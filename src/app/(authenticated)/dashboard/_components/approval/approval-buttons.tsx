import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { cn } from "~/lib/utils";

/** The one button that says yes. In dark mode it is the only thing in Tomato. */
export const OK_BUTTON = "bg-ok text-ok-foreground hover:bg-ok/90";

interface ApprovalButtonsProps {
  verb: string;
  deciding: "approve" | "deny" | null;
  onApprove: () => void;
  onSkip: () => void;
  /** Left out if nothing in the request is a text. */
  onEdit?: () => void;
  editRef?: React.Ref<HTMLButtonElement>;
}

/** The buttons keep their place and size while the answer is on its way. */
export function ApprovalButtons({
  verb,
  deciding,
  onApprove,
  onSkip,
  onEdit,
  editRef,
}: ApprovalButtonsProps) {
  const isBusy = deciding !== null;

  return (
    <>
      <Button
        size="touch"
        className={cn(OK_BUTTON, "min-w-0 flex-1 @max-[17rem]:basis-full")}
        disabled={isBusy}
        onClick={onApprove}
      >
        {deciding === "approve" && <Spinner />}
        <span className="truncate">{verb}</span>
      </Button>
      {onEdit && (
        <Button
          ref={editRef}
          variant="outline"
          size="touch"
          className="shadow-none"
          disabled={isBusy}
          onClick={onEdit}
        >
          Edit
        </Button>
      )}
      <Button variant="ghost" size="touch" disabled={isBusy} onClick={onSkip}>
        Skip
      </Button>
    </>
  );
}
