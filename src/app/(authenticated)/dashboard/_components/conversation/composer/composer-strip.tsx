import { useLayoutEffect, useRef } from "react";
import { AttachmentTile } from "./attachment-tile";
import type { Attachment } from "./attachment-uploads";
import { getPasteTitle } from "./get-paste-title";
import { RemoveButton } from "./remove-button";
import type { PastedText } from "./use-pasted-texts";

const keepFocus = (event: React.MouseEvent) => event.preventDefault();

interface ComposerStripProps {
  attachments: Attachment[];
  pasted: PastedText[];
  onRetry: (id: string) => void;
  onRemove: (attachment: Attachment) => void;
  onRemovePasted: (id: string) => void;
  onEditPasted: (pasted: PastedText) => void;
}

/** What goes along with the words: files, then pasted texts. */
export function ComposerStrip({
  attachments,
  pasted,
  onRetry,
  onRemove,
  onRemovePasted,
  onEditPasted,
}: ComposerStripProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const fileCount = attachments.length;
  const pastedCount = pasted.length;
  const beforeRef = useRef({ fileCount: 0, pastedCount: 0 });

  // Something new behind the others would look as if nothing had happened
  useLayoutEffect(() => {
    const before = beforeRef.current;
    beforeRef.current = { fileCount, pastedCount };
    const list = listRef.current;
    const newest =
      pastedCount > before.pastedCount
        ? list?.children[fileCount + pastedCount - 1]
        : fileCount > before.fileCount
          ? list?.children[fileCount - 1]
          : undefined;
    if (!list || !(newest instanceof HTMLElement)) return;
    const end = newest.offsetLeft + newest.offsetWidth + 12 - list.clientWidth;
    list.scrollLeft = Math.max(list.scrollLeft, end);
  }, [fileCount, pastedCount]);

  return (
    <ul
      ref={listRef}
      className="relative flex gap-2 overflow-x-auto overscroll-x-contain px-3 pt-3 pb-1 [scrollbar-width:none]"
    >
      {attachments.map((attachment) => (
        <li
          key={attachment.id}
          className="relative shrink-0 transition-opacity duration-120 starting:opacity-0"
        >
          <AttachmentTile
            attachment={attachment}
            onRetry={() => onRetry(attachment.id)}
          />
          <RemoveButton
            label={`Remove ${attachment.name}`}
            onRemove={() => onRemove(attachment)}
          />
        </li>
      ))}
      {pasted.map((item) => {
        const words = item.text.trim().split(/\s+/).length;
        const size = `${words} ${words === 1 ? "word" : "words"}`;
        return (
          <li
            key={item.id}
            className="relative shrink-0 transition-opacity duration-120 starting:opacity-0"
          >
            <button
              type="button"
              aria-label={`Pasted text, ${size}. Edit in the field`}
              onMouseDown={keepFocus}
              onClick={() => onEditPasted(item)}
              className="press bg-accent hover:bg-accent/70 focus-visible:ring-ring rounded-control text-detail flex h-18 w-52 flex-col justify-center gap-0.5 px-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset"
            >
              <span className="w-full truncate pr-5 font-semibold">
                {getPasteTitle(item.text)}
              </span>
              <span className="text-muted-foreground w-full truncate">
                {size} · Tap to edit
              </span>
            </button>
            <RemoveButton
              label="Remove pasted text"
              onRemove={() => onRemovePasted(item.id)}
            />
          </li>
        );
      })}
    </ul>
  );
}
