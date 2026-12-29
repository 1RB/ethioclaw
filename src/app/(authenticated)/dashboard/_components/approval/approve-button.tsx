import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";

interface ApproveButtonProps {
  verb: string;
  isApproving: boolean;
  isDisabled: boolean;
  onApprove: () => void;
}

/** The same in every state of the card, so that it never moves under a finger. */
export function ApproveButton({
  verb,
  isApproving,
  isDisabled,
  onApprove,
}: ApproveButtonProps) {
  return (
    <Button
      size="touch"
      className="max-w-full min-w-0 flex-1 @max-[17rem]:basis-full @md:min-w-36 @md:flex-none"
      disabled={isDisabled}
      onClick={onApprove}
    >
      {isApproving && <Spinner />}
      <span className="truncate">{verb}</span>
    </Button>
  );
}
