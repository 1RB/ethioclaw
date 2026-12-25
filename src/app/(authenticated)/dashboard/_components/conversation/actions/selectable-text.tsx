interface SelectableTextProps {
  text: string;
}

/** Bubbles can't be selected on touch, where holding opens the menu. This can. */
export function SelectableText({ text }: SelectableTextProps) {
  return (
    <p
      data-drawer-no-drag
      className="text-bubble pb-2 break-words whitespace-pre-wrap select-text"
    >
      {text}
    </p>
  );
}
