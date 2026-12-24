"use client";

import { useState } from "react";
import Image from "next/image";
import { Dialog as DialogPrimitive } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "~/lib/utils";
import type { ThreadPart } from "~/server/api/routers/conversation/thread-message";

type ImagePart = Extract<ThreadPart, { type: "image" }>;

const MAX_WIDTH = 240;
const MAX_HEIGHT = 320;

/** The box is known before the picture is, so nothing moves when it loads. */
function getBox({ width, height }: ImagePart): {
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

/** Pictures the user sent, each one tap away from its full size. */
export function MessageImages({
  images,
  joinsBelow,
}: {
  images: ImagePart[];
  joinsBelow: boolean;
}) {
  const [openAt, setOpenAt] = useState<number | null>(null);
  const [only] = images;
  const isGrid = images.length > 1;
  const shown = openAt === null ? undefined : images[openAt];

  return (
    <>
      <div className={cn(isGrid && "grid w-60 grid-cols-2 gap-0.5")}>
        {images.map((image, i) => (
          <button
            key={i}
            type="button"
            aria-label={
              isGrid ? `Open photo ${i + 1} of ${images.length}` : "Open photo"
            }
            onClick={() => setOpenAt(i)}
            style={isGrid || !only ? undefined : getBox(only)}
            className={cn(
              "bg-muted rounded-bubble focus-visible:ring-ring relative block max-w-full overflow-hidden outline-none focus-visible:ring-2",
              joinsBelow &&
                i === images.length - 1 &&
                "rounded-br-bubble-joined",
              isGrid && "aspect-square w-full",
              isGrid &&
                images.length % 2 === 1 &&
                i === 0 &&
                "col-span-2 aspect-[2/1]",
            )}
          >
            <Image
              src={image.url}
              alt=""
              fill
              unoptimized
              draggable={false}
              className="object-cover"
            />
          </button>
        ))}
      </div>

      <DialogPrimitive.Root
        open={shown !== undefined}
        onOpenChange={(open) => !open && setOpenAt(null)}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 fixed inset-0 z-50 duration-150" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            onClick={() => setOpenAt(null)}
            className="fixed inset-0 z-50 outline-none"
          >
            <DialogPrimitive.Title className="sr-only">
              Photo
            </DialogPrimitive.Title>
            {shown && (
              <Image
                src={shown.url}
                alt="Photo you sent"
                fill
                unoptimized
                className="touch-pinch-zoom object-contain"
              />
            )}
            <DialogPrimitive.Close
              aria-label="Close"
              className="press bg-secondary text-secondary-foreground focus-visible:ring-ring absolute top-[calc(env(safe-area-inset-top)+0.75rem)] right-3 flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-2"
            >
              <X className="size-5" />
            </DialogPrimitive.Close>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
