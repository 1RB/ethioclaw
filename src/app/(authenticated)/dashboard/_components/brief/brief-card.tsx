import type { BriefPublishInput } from "~/server/api/routers/trustclaw/agent/tools/brief-publish.schema";
import { BriefSections } from "./brief-sections";

interface BriefCardProps {
  headline: string;
  sections: BriefPublishInput["sections"];
}

export function BriefCard({ headline, sections }: BriefCardProps) {
  return (
    <article className="border-border bg-card rounded-panel @container w-full border px-4 pt-4 pb-1">
      <h3 className="text-card-title tracking-normal text-pretty break-words">
        {headline}
      </h3>
      <div className="border-border mt-3 border-t">
        <BriefSections sections={sections} />
      </div>
    </article>
  );
}
