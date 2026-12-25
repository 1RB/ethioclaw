import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { Spinner } from "~/components/ui/spinner";
import { focusComposer } from "./composer-focus";
import { getPasteTitle } from "./get-paste-title";
import type { ImageAttachment } from "./use-image-attachments";
import type { PastedText } from "./use-pasted-texts";

const keepFocus = (event: React.MouseEvent) => event.preventDefault();

interface ComposerStripProps {
  images: ImageAttachment[];
  pendingCount: number;
  pasted: PastedText[];
  onRemoveImage: (id: number) => void;
  onRemovePasted: (id: string) => void;
  onEditPasted: (pasted: PastedText) => void;
}

/** What goes along with the words: photos, then pasted texts. */
export function ComposerStrip({
  images,
  pendingCount,
  pasted,
  onRemoveImage,
  onRemovePasted,
  onEditPasted,
}: ComposerStripProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const photoCount = images.length + pendingCount;
  const pastedCount = pasted.length;
  const beforeRef = useRef({ photoCount: 0, pastedCount: 0 });

  // Something new behind the others would look as if nothing had happened
  useLayoutEffect(() => {
    const before = beforeRef.current;
    beforeRef.current = { photoCount, pastedCount };
    const list = listRef.current;
    const newest =
      pastedCount > before.pastedCount
        ? list?.children[photoCount + pastedCount - 1]
        : photoCount > before.photoCount
          ? list?.children[photoCount - 1]
          : undefined;
    if (!list || !(newest instanceof HTMLElement)) return;
    const end = newest.offsetLeft + newest.offsetWidth + 12 - list.clientWidth;
    list.scrollLeft = Math.max(list.scrollLeft, end);
  }, [photoCount, pastedCount]);

  return (
    <ul
      ref={listRef}
      className="relative flex gap-2 overflow-x-auto overscroll-x-contain px-3 pt-3 pb-1 [scrollbar-width:none]"
    >
      {images.map(({ id, data, name }) => (
        <li
          key={id}
          className="relative shrink-0 transition-opacity duration-120 starting:opacity-0"
        >
          <Image
            src={data}
            alt={name}
            width={72}
            height={72}
            unoptimized
            className="rounded-control size-18 object-cover"
          />
          <RemoveButton
            label={`Remove ${name}`}
            onRemove={() => onRemoveImage(id)}
          />
        </li>
      ))}
      {Array.from({ length: pendingCount }, (_, i) => (
        <li
          key={`pending-${i}`}
          className="bg-muted rounded-control flex size-18 shrink-0 items-center justify-center"
        >
          <Spinner className="text-muted-foreground size-5" />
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

interface RemoveButtonProps {
  label: string;
  onRemove: () => void;
}

function RemoveButton({ label, onRemove }: RemoveButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onMouseDown={keepFocus}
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
