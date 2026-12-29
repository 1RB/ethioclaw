import { ApprovalDetails } from "./approval-details";
import { ApprovalField } from "./approval-field";
import type { CardCall } from "./get-card-calls";

interface ApprovalCallsProps {
  calls: CardCall[];
  /** With all the details in sight, once they were asked for. */
  isWhole?: boolean;
}

/** Every field that will be sent, never a summary. */
export function ApprovalCalls({ calls, isWhole = false }: ApprovalCallsProps) {
  return (
    <div className="divide-border divide-y">
      {calls.map(({ index, action, fields, details }) => (
        <section key={index} className="py-3 first:pt-0 last:pb-0">
          {/* The title already names a single action. */}
          {calls.length > 1 && (
            <h4 className="text-detail mb-2 font-medium">
              {index + 1}. {action}
            </h4>
          )}
          <dl className="space-y-2.5">
            {[...fields, ...(isWhole ? details : [])].map((field, i) => (
              <ApprovalField key={`${i}-${field.label}`} {...field} />
            ))}
          </dl>
          {!isWhole && <ApprovalDetails label="All details" fields={details} />}
        </section>
      ))}
    </div>
  );
}
