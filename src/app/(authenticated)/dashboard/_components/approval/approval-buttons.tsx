import { useState, type ComponentProps } from "react";
import { SwapText } from "~/components/core/swap-text";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { cn } from "~/lib/utils";

/** The one button that says yes. In dark mode it is the only thing in Tomato. */
const OK_BUTTON = "bg-ok text-ok-foreground hover:bg-ok/90";

interface DecideButtonProps extends Omit<
  ComponentProps<typeof Button>,
  "children"
> {
  label: string;
  /** It was pressed, and what became of it isn't known yet. */
  isBusy: boolean;
  /** Long enough to say so. The spinner stands where the words were. */
  isSlow: boolean;
}

/** Keeps its place, size and colour while the answer to it is on its way. */
function DecideButton({
  label,
  isBusy,
  isSlow,
  disabled,
  onClick,
  className,
  ...props
}: DecideButtonProps) {
  const spins = isBusy && isSlow;
  // It fades out before it goes, and only then stops turning
  const [hasSpinner, setHasSpinner] = useState(spins);
  if (spins && !hasSpinner) setHasSpinner(true);
  return (
    <Button
      size="touch"
      // Not `disabled`, which would pale it and take the focus away
      aria-disabled={isBusy}
      aria-busy={isBusy}
      disabled={disabled && !isBusy}
      onClick={(event) => {
        if (!isBusy) onClick?.(event);
      }}
      className={cn("relative", className)}
      {...props}
    >
      <SwapText text={label} align="center" isHidden={spins} />
      {hasSpinner && (
        <span
          onTransitionEnd={() => setHasSpinner(spins)}
          className={cn(
            "absolute inset-0 flex items-center justify-center transition-opacity duration-110 ease-out starting:opacity-0",
            !spins && "opacity-0",
          )}
        >
          <Spinner />
        </span>
      )}
    </Button>
  );
}

interface YesButtonProps {
  verb: string;
  deciding: "approve" | "deny" | null;
  isSlow?: boolean;
  onApprove: () => void;
  className?: string;
}

function YesButton({
  verb,
  deciding,
  isSlow = false,
  onApprove,
  className,
}: YesButtonProps) {
  return (
    <DecideButton
      // The cat has its paws on the card until this one is pressed
      data-yes=""
      label={verb}
      isBusy={deciding === "approve"}
      isSlow={isSlow}
      disabled={deciding !== null}
      onClick={onApprove}
      className={cn(OK_BUTTON, "min-w-0 flex-1", className)}
    />
  );
}

interface EditButtonsProps extends YesButtonProps {
  onCancel: () => void;
}

/** While the texts of a request are being changed. */
export function EditButtons({ onCancel, ...yes }: EditButtonsProps) {
  return (
    <>
      <Button
        variant="ghost"
        size="touch"
        disabled={yes.deciding !== null}
        onClick={onCancel}
      >
        Cancel
      </Button>
      <YesButton {...yes} />
    </>
  );
}

interface ApprovalButtonsProps extends YesButtonProps {
  onSkip: () => void;
  /** Left out if nothing in the request is a text. */
  onEdit?: () => void;
  editRef?: React.Ref<HTMLButtonElement>;
}

/** The buttons keep their place and size while the answer is on its way. */
export function ApprovalButtons({
  onSkip,
  onEdit,
  editRef,
  ...yes
}: ApprovalButtonsProps) {
  const { deciding, isSlow = false } = yes;
  const isBusy = deciding !== null;

  return (
    <>
      <YesButton {...yes} className="@max-[17rem]:basis-full" />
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
      <DecideButton
        label="Skip"
        variant="ghost"
        isBusy={deciding === "deny"}
        isSlow={isSlow}
        disabled={isBusy}
        onClick={onSkip}
      />
    </>
  );
}
