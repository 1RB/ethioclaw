import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";

interface ApprovalButtonsProps {
  verb: string;
  deciding: "approve" | "deny" | null;
  /** Something has to be typed first. */
  isIncomplete: boolean;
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
  isIncomplete,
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
        className="min-w-0 flex-1 @max-[17rem]:basis-full"
        disabled={isBusy || isIncomplete}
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
