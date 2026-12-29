import { ChevronRight } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import { ApprovalField } from "./approval-field";
import type { CardField } from "./get-card-calls";

interface ApprovalDetailsProps {
  label: string;
  fields: CardField[];
  /** The closed row says no more than its label. */
  isQuiet?: boolean;
  /** Below them, such as a button to change them. */
  children?: React.ReactNode;
}

/** The rest of the payload. The closed row names what is in it. */
export function ApprovalDetails({
  label,
  fields,
  isQuiet,
  children,
}: ApprovalDetailsProps) {
  if (fields.length === 0) return null;

  return (
    <Collapsible>
      <CollapsibleTrigger className="group focus-visible:ring-ring text-muted-foreground hover:text-foreground text-detail rounded-control -mx-1 flex min-h-11 w-[calc(100%+0.5rem)] items-center gap-1.5 px-1 text-left transition-colors outline-none focus-visible:ring-2">
        <ChevronRight
          aria-hidden
          className="size-3.5 shrink-0 transition-transform group-data-[state=open]:rotate-90"
        />
        <span className="shrink-0 font-medium">{label}</span>
        {!isQuiet && (
          <span className="min-w-0 truncate group-data-[state=open]:hidden">
            {fields.map((field) => field.label).join(", ")}
          </span>
        )}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <dl className="space-y-2.5 pt-1 pb-2">
          {fields.map((field, i) => (
            <ApprovalField key={`${i}-${field.label}`} {...field} />
          ))}
        </dl>
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
