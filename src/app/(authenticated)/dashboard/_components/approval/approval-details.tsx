import { describeSlug } from "~/server/api/routers/trustclaw/agent/approvals/describe-slug";
import { getApprovalFields } from "./get-approval-fields";

interface ApprovalDetailsProps {
  toolName: string;
  input: Record<string, unknown>;
}

/** Shows the exact payload that will run: every field, never a summary. */
export function ApprovalDetails({ toolName, input }: ApprovalDetailsProps) {
  const calls = getApprovalFields(toolName, input);

  return (
    <div className="space-y-4">
      {calls.map((call, i) => (
        <section key={i} className="space-y-2">
          {/* The card's title already names a single action. */}
          {calls.length > 1 && (
            <p className="text-sm font-medium">{describeSlug(call.slug)}</p>
          )}
          <dl className="space-y-2 text-sm">
            {call.fields.map(({ label, value }) => (
              <div key={label} className="grid gap-x-4 sm:grid-cols-[8rem_1fr]">
                <dt className="text-muted-foreground break-words first-letter:uppercase">{label}</dt>
                <dd className="max-h-72 min-w-0 overflow-y-auto break-words whitespace-pre-wrap">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
