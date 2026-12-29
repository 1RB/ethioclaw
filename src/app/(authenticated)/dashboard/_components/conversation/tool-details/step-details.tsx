import { describeSlug } from "~/server/api/routers/trustclaw/agent/approvals/describe-slug";
import { MarkdownText } from "../message/markdown-text";
import { getMultiExecInfo } from "../../tool-results/multi-exec/schema";
import type { ToolLogEntry } from "../../tool-results/tool-log-entry";
import { getToolDetails } from "./get-details";
import { ToolDetailsSection } from "./tool-details-section";

const CALL_STATUS = {
  success: "Done",
  error: "Didn't work",
  pending: "Not finished",
} as const;

export function StepDetails({ entry }: { entry: ToolLogEntry }) {
  const { report, sections } = getToolDetails(entry);
  const calls =
    entry.status === "held" ? [] : (getMultiExecInfo(entry)?.tools ?? []);

  return (
    <div className="space-y-4">
      {entry.error && (
        <p className="text-destructive text-row break-words">{entry.error}</p>
      )}
      {calls.length > 1 && (
        <ul className="divide-border text-row divide-y">
          {calls.map((call, i) => (
            <li key={i} className="py-2">
              <div className="flex justify-between gap-4">
                <span className="min-w-0 break-words">
                  {describeSlug(call.slug)}
                </span>
                <span className="text-muted-foreground shrink-0">
                  {CALL_STATUS[call.status]}
                </span>
              </div>
              {call.error && (
                <p className="text-destructive mt-1 break-words">
                  {call.error}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {report && <MarkdownText text={report} />}
      {sections.map(({ title, value }) => (
        <ToolDetailsSection key={title} title={title} value={value} />
      ))}
      {entry.status === "executing" && (
        <p className="text-muted-foreground text-row">
          Still running. The result will appear here.
        </p>
      )}
    </div>
  );
}
