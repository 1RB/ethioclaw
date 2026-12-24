interface EmailSuggestionProps {
  email: string;
  onAccept: () => void;
}

/** Offers the address that they probably meant. */
export function EmailSuggestion({ email, onAccept }: EmailSuggestionProps) {
  return (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onAccept}
      className="focus-visible:ring-ring text-detail relative w-fit max-w-full rounded-sm text-left break-words outline-none after:absolute after:-inset-x-2 after:-inset-y-3 focus-visible:ring-2"
    >
      Did you mean{" "}
      <span className="font-medium underline underline-offset-2">{email}</span>?
    </button>
  );
}
