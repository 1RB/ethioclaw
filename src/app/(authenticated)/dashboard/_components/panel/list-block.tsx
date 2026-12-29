import { ArrowUpRight } from "lucide-react";
import type { PanelBlock } from "~/server/api/routers/trustclaw/agent/tools/panel-save.schema";
import { isHttpUrl } from "./is-http-url";

type ListBlockProps = Pick<Extract<PanelBlock, { type: "list" }>, "items">;

export function ListBlock({ items }: ListBlockProps) {
  return (
    <ul className="divide-border divide-y">
      {items.map(({ title, detail, url }, i) => {
        const content = (
          <>
            <span className="min-w-0 flex-1">
              <span className="block font-medium break-words">{title}</span>
              {detail && (
                <span className="text-muted-foreground mt-0.5 block break-words">
                  {detail}
                </span>
              )}
            </span>
            {isHttpUrl(url) && (
              <ArrowUpRight
                aria-hidden
                className="text-muted-foreground mt-0.5 size-4 shrink-0"
              />
            )}
          </>
        );

        return (
          <li key={`${i}-${title}`} className="py-1 first:pt-0 last:pb-0">
            {isHttpUrl(url) ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:bg-accent focus-visible:ring-ring rounded-control -mx-2 flex min-h-11 items-start gap-3 px-2 py-2 transition-colors outline-none focus-visible:ring-2 pointer-fine:min-h-9"
              >
                {content}
              </a>
            ) : (
              <div className="flex items-start gap-3 py-2">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
