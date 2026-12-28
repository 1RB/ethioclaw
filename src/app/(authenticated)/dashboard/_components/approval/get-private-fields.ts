import {
  describedFill,
  type PrivateField,
} from "~/server/browser/browser-call.schema";
import { getFieldLabel } from "./get-field-label";

export interface PrivateInput extends PrivateField {
  /** Its place in the form. */
  field: number;
  label: string;
}

/** What only the user can type into a form in the browser. */
export function getPrivateFields(
  toolName: string,
  input: Record<string, unknown>,
): PrivateInput[] {
  if (toolName !== "browser_fill") return [];
  const fields = describedFill.safeParse(input).data?.fields ?? [];
  return fields.flatMap(({ field, private: asked }, index) =>
    // One that is made up for them is nothing to type.
    asked && !asked.made
      ? [{ ...asked, field: index, label: getFieldLabel(field) }]
      : [],
  );
}
