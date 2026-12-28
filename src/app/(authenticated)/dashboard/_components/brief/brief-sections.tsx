import type { BriefPublishInput } from "~/server/api/routers/trustclaw/agent/tools/brief-publish.schema";

/** What a brief says below its headline. Needs a size container around it. */
export function BriefSections({
  sections,
}: Pick<BriefPublishInput, "sections">) {
  return (
    <div className="divide-border divide-y">
      {sections.map(({ title, items }, i) => (
        <section
          key={`${i}-${title}`}
          className="grid gap-x-6 gap-y-1 py-3 @md:grid-cols-[7rem_1fr]"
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
  );
}
