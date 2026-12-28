import {
  browserCall,
  MAX_TYPED_KEYS,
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
        ...(input.confirms
          ? [toField("Then answer OK to", input.confirms, ["confirms"])]
          : []),
        toField("Page", input.page, ["page"]),
      ];
    case "browser_fill":
      return [
        ...input.fields.map(({ field, value, private: asked }, index) =>
          toField(
            getFieldLabel(field),
            asked?.made
              ? "A new one, made and saved for you"
              : asked
                ? "Private"
                : value,
            ["fields", String(index), "value"],
            !asked,
          ),
        ),
        ...(input.submit
          ? [toField("Then press", input.submit, ["submit"])]
          : []),
        toField("Page", input.page, ["page"]),
      ];
    case "browser_click_at":
      return [
        toField(
          input.kind === "double"
            ? "Double-click"
            : input.kind === "right"
              ? "Right-click"
              : "Click",
          input.element,
          ["element"],
        ),
        toField("Page", input.page, ["page"]),
      ];
    case "browser_drag":
      return [
        toField("Drag", input.element, ["element"]),
        toField("To", input.onto, ["onto"]),
        toField("Page", input.page, ["page"]),
      ];
    case "browser_type":
      return [
        toField("Type", input.text, ["text"], true),
        toField("Into", input.element, ["element"]),
        ...(input.text.includes("\n") && input.text.length <= MAX_TYPED_KEYS
          ? [toField("Each new line", "Presses Enter", ["newLines"])]
          : []),
        ...(input.pressEnter
          ? [toField("Then press", "Enter", ["pressEnter"])]
          : []),
        toField("Page", input.page, ["page"]),
      ];
    case "browser_key":
      return [
        toField(
          "Press",
          (input.times ?? 1) > 1
            ? `${input.key}, ${input.times} times`
            : input.key,
          ["key"],
        ),
        toField("In", input.element, ["element"]),
        toField("Page", input.page, ["page"]),
      ];
    case "browser_upload":
      return [
        toField("File", input.fileName, ["fileName"]),
        toField("Into", input.element, ["element"]),
        toField("Page", input.page, ["page"]),
      ];
  }
}

/** Null if it isn't a call of the browser. Only what it types can be changed. */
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
