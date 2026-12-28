import Image from "next/image";
import { cn } from "~/lib/utils";
import { getFileKind } from "./get-file-kind";
import { getFileSource } from "./local-previews";
import { isPicture, type ShownFile } from "./shown-file";

interface FileThumbProps {
  file: ShownFile;
  /** Its size and corners. */
  className: string;
}

/** A small stand-in for a file: the picture itself, or the sign of its kind. */
export function FileThumb({ file, className }: FileThumbProps) {
  if (file.type === "image" || isPicture(file)) {
    return (
      <Image
        src={getFileSource(file)}
        alt=""
        width={96}
        height={96}
        unoptimized
        draggable={false}
        className={cn("shrink-0 object-cover", className)}
      />
    );
  }
  const { icon: Icon } = getFileKind(file);
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center bg-current/10",
        className,
      )}
    >
      <Icon className="size-1/2" />
    </span>
  );
}
