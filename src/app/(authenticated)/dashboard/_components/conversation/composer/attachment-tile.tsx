import Image from "next/image";
import { RotateCw } from "lucide-react";
import { cn } from "~/lib/utils";
import { formatSize } from "~/server/files/format-size";
import { FileName } from "../files/file-name";
import { getFileKind } from "../files/get-file-kind";
import type { Attachment } from "./attachment-uploads";
import { UploadBar } from "./upload-bar";

const keepFocus = (event: React.MouseEvent) => event.preventDefault();

interface AttachmentTileProps {
  attachment: Attachment;
  onRetry: () => void;
}

/** A file above the words: a picture as itself, anything else by its name. */
export function AttachmentTile({ attachment, onRetry }: AttachmentTileProps) {
  const { name, size, previewUrl, state, progress } = attachment;
  const { icon: Icon, label } = getFileKind(attachment);
  const hasFailed = state === "failed";
  const isUnderWay = state === "preparing" || state === "uploading";

  const content = previewUrl ? (
    <>
      <Image
        src={previewUrl}
        alt={name}
        fill
        unoptimized
        className="object-cover"
      />
      <span
        className={cn(
          "bg-background/65 text-foreground absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200",
          (isUnderWay || hasFailed) && "opacity-100",
        )}
      >
        {hasFailed && (
          <RotateCw aria-hidden className="text-destructive size-6" />
        )}
        <span
          className={cn(
            "absolute inset-x-2.5 bottom-2.5",
            hasFailed && "hidden",
          )}
        >
          <UploadBar progress={progress} />
        </span>
      </span>
    </>
  ) : (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-[0.625rem] bg-current/10">
        {hasFailed ? (
          <RotateCw aria-hidden className="text-destructive size-5" />
        ) : (
          <Icon aria-hidden className="size-5" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block pr-4 font-semibold">
          <FileName name={name} />
        </span>
        <span
          className={cn(
            "block truncate",
            hasFailed ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {hasFailed
            ? "Tap to try again"
            : state === "uploading"
              ? `Uploading ${Math.round(progress * 100)}%`
              : `${label} · ${formatSize(size)}`}
        </span>
        <span
          className={cn(
            "mt-1.5 block transition-opacity duration-200",
            !isUnderWay && "hidden",
          )}
        >
          <UploadBar progress={progress} />
        </span>
      </span>
    </>
  );
  const look = cn(
    "rounded-control bg-accent text-detail relative flex h-18 items-center overflow-hidden text-left",
    previewUrl ? "w-18" : "w-56 gap-2.5 px-3",
  );

  return hasFailed ? (
    <button
      type="button"
      aria-label={`${name} didn't upload. Try again`}
      onMouseDown={keepFocus}
      onClick={onRetry}
      className={cn(
        look,
        "press focus-visible:ring-ring outline-none focus-visible:ring-2 focus-visible:ring-inset",
      )}
    >
      {content}
    </button>
  ) : (
    <div className={look}>{content}</div>
  );
}
