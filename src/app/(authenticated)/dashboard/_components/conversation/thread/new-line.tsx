/** Marks where the unread messages start. */
export function NewLine() {
  return (
    <div
      role="separator"
      aria-label="New messages"
      data-new-line
      className="text-signal text-label flex items-center gap-3 pt-5 pb-1"
    >
      <span className="bg-signal/40 h-px flex-1" />
      New
      <span className="bg-signal/40 h-px flex-1" />
    </div>
  );
}
