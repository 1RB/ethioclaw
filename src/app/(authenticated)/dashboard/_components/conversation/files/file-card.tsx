import { Download, Play } from "lucide-react";
import { formatSize } from "~/server/files/format-size";
import type { ThreadFilePart } from "~/server/api/routers/conversation/thread-message";
import { cn } from "~/lib/utils";
import { getBubbleClass, type BubbleShape } from "../message/bubble-shape";
import { FileName } from "./file-name";
import { getFileKind } from "./get-file-kind";
import { saveFile } from "./save-file";

interface FileCardProps extends BubbleShape {
  file: ThreadFilePart;
  /** For what can be watched here. Anything else is saved. */
  onOpen?: () => void;
}

/** A file in the thread, in the shape and colours of a bubble. */
export function FileCard({ file, onOpen, ...shape }: FileCardProps) {
  const { icon: Icon, label } = getFileKind(file);
  const size = formatSize(file.size);
  const Action = onOpen ? Play : Download;

  return (
    <button
      type="button"
      aria-label={`${onOpen ? "Play" : "Download"} ${file.name}, ${label}, ${size}`}
      onClick={onOpen ?? (() => saveFile(file))}
      className={cn(
        getBubbleClass(shape),
        "press focus-visible:ring-ring flex w-72 max-w-full items-center gap-3 p-2 pr-3.5 text-left outline-none focus-visible:ring-2",
      )}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-[0.875rem] bg-current/10">
        <Icon aria-hidden className="size-5.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-row block font-medium">
          <FileName name={file.name} />
        </span>
        <span className="text-detail block opacity-70">
          {label} · {size}
        </span>
      </span>
      <Action aria-hidden className="size-4.5 shrink-0 opacity-70" />
    </button>
  );
}
