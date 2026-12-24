"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { z } from "zod";
import { panelBlocks } from "~/server/api/routers/trustclaw/agent/tools/panel-save.schema";
import { PanelBody } from "../../../panel/panel-body";
import type { ToolLogEntry } from "../../../tool-results/tool-log-entry";

const panelMeta = z.object({
  title: z.string().catch("Panel"),
  emoji: z.string().optional().catch(undefined),
});

export function InlinePanel({ args }: Pick<ToolLogEntry, "args">) {
  const blocks = useMemo(() => panelBlocks.safeParse(args.blocks), [args]);
  if (!blocks.success) return null;
  const { title, emoji } = panelMeta.parse(args);

  return (
    <section className="border-border bg-card overflow-hidden rounded-xl border">
      <div className="p-4 md:p-5">
        <h3 className="mb-4 text-base break-words">
          {emoji && (
            <span aria-hidden className="mr-2">
              {emoji}
            </span>
          )}
          {title}
        </h3>
        <PanelBody blocks={blocks.data} />
      </div>
      <Link
        href="/dashboard"
        className="border-border text-muted-foreground hover:text-foreground focus-visible:ring-ring flex min-h-11 items-center justify-between border-t px-4 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset md:px-5"
      >
        Open on Home
        <ArrowRight className="size-4" />
      </Link>
    </section>
  );
}
