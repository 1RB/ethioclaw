import type { BriefPublishInput } from "~/server/api/routers/trustclaw/agent/tools/brief-publish.schema";

interface BriefCardProps {
  headline: string;
  sections: BriefPublishInput["sections"];
}

export function BriefCard({ headline, sections }: BriefCardProps) {
  return (
    <article className="border-border bg-card rounded-panel @container w-full border p-4">
      <h3 className="text-card-title tracking-normal text-pretty break-words">
        {headline}
      </h3>
      <div className="divide-border border-border mt-3 divide-y border-t">
        {sections.map(({ title, items }, i) => (
          <section
            key={`${i}-${title}`}
            className="grid gap-x-6 gap-y-1 py-3 last:pb-0 @md:grid-cols-[7rem_1fr]"
          >
            <h4 className="text-muted-foreground text-detail font-normal tracking-normal break-words @md:pt-0.5">
              {title}
            </h4>
            <ul className="text-row min-w-0 space-y-1.5">
              {items.map((item, itemIndex) => (
                <li key={itemIndex} className="break-words">
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </article>
  );
}
