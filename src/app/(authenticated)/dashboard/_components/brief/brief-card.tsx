"use client";

import type { BriefPublishInput } from "~/server/api/routers/trustclaw/agent/tools/brief-publish.schema";

interface BriefCardProps {
  headline: string;
  sections: BriefPublishInput["sections"];
}

export function BriefCard(_props: BriefCardProps) {
  return null;
}
