import { getExtension } from "~/server/files/media-type";

const KEPT = 4;

/** Cut in the middle if it is too long, since its ending says what it is. */
export function FileName({ name }: { name: string }) {
  const extension = getExtension(name);
  const kept = extension ? extension.length + 1 + KEPT : 0;
  const isSplit = kept > 0 && name.length > kept;

  return (
    <span className="flex min-w-0">
      <span className="truncate whitespace-pre">
        {isSplit ? name.slice(0, -kept).trimEnd() : name}
      </span>
      {isSplit && (
        <span className="shrink-0 whitespace-pre">
          {name.slice(-kept).trimStart()}
        </span>
      )}
    </span>
  );
}
