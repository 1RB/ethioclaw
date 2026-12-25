import Image from "next/image";
import { X } from "lucide-react";
import { Spinner } from "~/components/ui/spinner";
import type { ImageAttachment } from "./use-image-attachments";

interface ComposerImagesProps {
  images: ImageAttachment[];
  pendingCount: number;
  onRemove: (id: number) => void;
}

export function ComposerImages({
  images,
  pendingCount,
  onRemove,
}: ComposerImagesProps) {
  return (
    <ul className="flex gap-2 overflow-x-auto px-3 pt-3 pb-1">
      {images.map(({ id, data, name }) => (
        <li key={id} className="relative shrink-0">
          <Image
            src={data}
            alt={name}
            width={72}
            height={72}
            unoptimized
            className="rounded-control size-18 object-cover"
          />
          <button
            type="button"
            aria-label={`Remove ${name}`}
            onClick={() => onRemove(id)}
            className="focus-visible:ring-ring focus-visible:rounded-control absolute top-0 right-0 flex size-11 items-start justify-end p-1 outline-none focus-visible:ring-2"
          >
            <span className="bg-primary text-primary-foreground flex size-5 items-center justify-center rounded-full">
              <X className="size-3.5" />
            </span>
          </button>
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
    </ul>
  );
}
