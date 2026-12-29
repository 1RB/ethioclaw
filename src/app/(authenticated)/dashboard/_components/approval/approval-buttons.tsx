import { Button } from "~/components/ui/button";
import { ApproveButton } from "./approve-button";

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
      <ApproveButton
        verb={verb}
        isApproving={deciding === "approve"}
        isDisabled={isBusy || isIncomplete}
        onApprove={onApprove}
      />
      {onEdit && (
        <Button
          ref={editRef}
          variant="outline"
          size="touch"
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
