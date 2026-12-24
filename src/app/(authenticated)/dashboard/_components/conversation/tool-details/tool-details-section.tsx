import { CopyButton } from "../message/copy-button";

/** Tool output can run to megabytes. Copy still takes all of it. */
const MAX_SHOWN = 20_000;

function format(value: unknown): string {
  if (typeof value === "string") return value;
  return JSON.stringify(value, null, 2) ?? "";
}

interface ToolDetailsSectionProps {
  title: string;
  value: unknown;
}

export function ToolDetailsSection({ title, value }: ToolDetailsSectionProps) {
  const text = format(value);

  return (
    <section>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{title}</h3>
        <CopyButton text={text} label={`Copy ${title.toLowerCase()}`} />
      </div>
      <pre className="bg-muted mt-1 rounded-lg p-3 font-mono text-xs leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap">
        {text.slice(0, MAX_SHOWN)}
      </pre>
      {text.length > MAX_SHOWN && (
        <p className="text-muted-foreground mt-2 text-xs">
          Showing the first part. Copy to get all of it.
        </p>
      )}
    </section>
  );
}
