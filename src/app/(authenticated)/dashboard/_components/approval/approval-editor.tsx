import { useId } from "react";
import type { ApprovalEdit } from "~/server/api/routers/assistant/decideApproval.schema";
import { Textarea } from "~/components/ui/textarea";
import { cn } from "~/lib/utils";
import type { CardCall, CardField } from "./get-card-calls";

interface ApprovalEditorProps {
  /** With the changes so far in them. */
  calls: CardCall[];
  onChange: (edit: ApprovalEdit) => void;
}

/** Only texts that are there already. What is called can never change here. */
export function ApprovalEditor({ calls, onChange }: ApprovalEditorProps) {
  const id = useId();

  const renderField = (call: number, { label, leaves, isCode }: CardField) =>
    leaves
      .filter(({ isEditable }) => isEditable)
      .map(({ key, value }, i, editable) => {
        const fieldId = `${id}-${call}-${key.join("-")}`;
        const isBody = isCode || label === "Body" || value.includes("\n");
        return (
          <div key={fieldId}>
            <label
              htmlFor={fieldId}
              className="text-muted-foreground text-detail mb-1 block"
            >
              {editable.length > 1 ? `${label} ${i + 1}` : label}
            </label>
            <Textarea
              id={fieldId}
              value={value}
              rows={1}
              spellCheck={!isCode}
              className={cn(
                "rounded-control bg-background min-h-11 resize-none text-base shadow-none md:text-base pointer-fine:text-[15px]",
                isBody && "min-h-36",
                isCode && "font-mono pointer-fine:text-[13px]",
              )}
              onChange={(event) =>
                onChange({ call, key, value: event.target.value })
              }
            />
          </div>
        );
      });

  return (
    <div className="space-y-5">
      {calls.map(({ index, action, fields }) => (
        <section key={index} className="space-y-3">
          {calls.length > 1 && (
            <h4 className="text-row font-medium">
              {index + 1}. {action}
            </h4>
          )}
          {fields.flatMap((field) => renderField(index, field))}
        </section>
      ))}
    </div>
  );
}
