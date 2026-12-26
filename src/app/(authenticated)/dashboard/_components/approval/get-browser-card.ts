import {
  browserCall,
  type BrowserCall,
} from "~/server/browser/browser-call.schema";
import { describeAction } from "~/server/api/routers/trustclaw/agent/approvals/describe-action";
import { getFieldLabel } from "./get-field-label";
import type { CardCall, CardField } from "./get-card-calls";

function toField(
  label: string,
  value: string,
  key: string[],
  isEditable = false,
): CardField {
  return { label, value, leaves: [{ key, value, isEditable }], isCode: false };
}

function getFields({ toolName, input }: BrowserCall): CardField[] {
  switch (toolName) {
    case "browser_open":
      return [toField("Address", input.url, ["url"], true)];
    case "browser_click":
      return [
        toField("Press", input.element, ["element"]),
        toField("Page", input.page, ["page"]),
      ];
    case "browser_fill":
      return [
        ...input.fields.map(({ field, value, private: asked }, index) =>
          toField(
            getFieldLabel(field),
            asked ? "Private" : value,
            ["fields", String(index), "value"],
            !asked,
          ),
        ),
        ...(input.submit
          ? [toField("Then press", input.submit, ["submit"])]
          : []),
        toField("Page", input.page, ["page"]),
      ];
  }
}

/** Null if it isn't a call of the browser. Only the values can be changed. */
export function getBrowserCard(
  toolName: string,
  input: Record<string, unknown>,
): CardCall | null {
  const parsed = browserCall.safeParse({ toolName, input });
  if (!parsed.success) return null;
  return {
    index: 0,
    action: describeAction([toolName]),
    fields: getFields(parsed.data),
    details: [],
  };
}
