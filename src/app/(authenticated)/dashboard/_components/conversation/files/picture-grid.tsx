"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "~/lib/utils";
import type { BubbleShape } from "../message/bubble-shape";
import { getFileSource } from "./local-previews";
import type { ShownFile } from "./shown-file";

const MAX_WIDTH = 240;
const MAX_HEIGHT = 320;
/** The last one says how many more there are. */
const MAX_SHOWN = 4;

/** The box is known before the picture is, so nothing moves when it loads. */
function getBox({ width, height }: ShownFile): {
  width: number;
  aspectRatio: number;
} {
  const ratio = width && height ? width / height : 4 / 3;
  const aspectRatio = Math.min(2.5, Math.max(0.5, ratio));
  return {
    aspectRatio,
    width: Math.round(Math.min(MAX_WIDTH, MAX_HEIGHT * aspectRatio)),
  };
}

interface PictureGridProps extends BubbleShape {
  pictures: ShownFile[];
  onOpen: (picture: ShownFile) => void;
}

/** The pictures of one message, each a tap away from its full size. */
export function PictureGrid({
  pictures,
  side,
  joinsAbove,
  joinsBelow,
  onOpen,
}: PictureGridProps) {
  const [broken, setBroken] = useState<string[]>([]);
  const shown = pictures.slice(0, MAX_SHOWN);
  const [only] = shown;
  const isGrid = shown.length > 1;
  const isOdd = shown.length % 2 === 1;
  const hidden = pictures.length - shown.length;
  const last = shown.length - 1;
  // The corners towards the edge that its side is on
  const top = isGrid && !isOdd && side === "me" ? 1 : 0;
  const bottom = side === "me" || !isGrid ? last : last - 1;

  return (
    <div className={cn(isGrid && "grid w-60 max-w-full grid-cols-2 gap-0.5")}>
      {shown.map((picture, i) => (
        <button
          key={i}
          type="button"
          aria-label={
            isGrid ? `Open photo ${i + 1} of ${pictures.length}` : "Open photo"
          }
          onClick={() => onOpen(picture)}
          style={isGrid || !only ? undefined : getBox(only)}
          className={cn(
            "bg-muted rounded-bubble focus-visible:ring-ring relative block max-w-full overflow-hidden outline-none focus-visible:z-10 focus-visible:ring-2",
            joinsAbove &&
              i === top &&
              (side === "me"
                ? "rounded-tr-bubble-joined"
                : "rounded-tl-bubble-joined"),
            joinsBelow &&
              i === bottom &&
              (side === "me"
                ? "rounded-br-bubble-joined"
                : "rounded-bl-bubble-joined"),
            isGrid && "aspect-square w-full",
            isGrid && isOdd && i === 0 && "col-span-2 aspect-[2/1]",
          )}
        >
          {broken.includes(picture.url) ? (
            <span className="text-muted-foreground flex size-full items-center justify-center">
              <ImageOff aria-label="It can't be loaded" className="size-6" />
            </span>
          ) : (
            <Image
              src={getFileSource(picture)}
              alt=""
              fill
              unoptimized
              draggable={false}
              onError={() => setBroken((urls) => [...urls, picture.url])}
              className="object-cover"
            />
          )}
          {hidden > 0 && i === last && (
            <span
              aria-hidden
              className="bg-background/60 text-foreground text-page-title absolute inset-0 flex items-center justify-center"
            >
              +{hidden}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
