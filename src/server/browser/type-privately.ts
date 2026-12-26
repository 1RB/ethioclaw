import type { Page } from "playwright-core";
import { BrowserError } from "./browser-error";
import type { ElementDescription } from "./describe-element";
import { isFirstBox } from "./fit-value";

const NEXT_BOX_MS = 60;

/** Runs in the page, on the field itself. */
function setValue(node: Node, value: string): void {
  const field = node as HTMLInputElement;
  const { prototype } =
    field.tagName === "TEXTAREA" ? HTMLTextAreaElement : HTMLInputElement;
  field.focus();
  // The way around the setters that frameworks put on the element.
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
}

function isTypingHere(node: Node): boolean {
  const { ownerDocument } = node;
  return (
    !!ownerDocument?.hasFocus() &&
    ownerDocument.activeElement?.tagName === "INPUT"
  );
}

/**
 * Puts a value into this one field. Keys would go to whatever has the focus,
 * which another site on the page can take, so they are only for codes that are
 * spread over several boxes. The value has to fit, see `fitValue`.
 */
export async function typePrivately(
  page: Page,
  { handle, tag, maxLength }: ElementDescription,
  value: string,
): Promise<void> {
  if (tag === "select") {
    await handle.selectOption({ label: value });
    return;
  }
  if (!isFirstBox(maxLength, value)) {
    await handle.evaluate(setValue, value);
    const isTaken = await handle.evaluate(
      (node, wanted) => !wanted || (node as HTMLInputElement).value !== "",
      value,
    );
    if (!isTaken) throw new BrowserError("The field didn't take the value.");
    return;
  }
  await handle.evaluate(setValue, "");
  for (const char of value) {
    if (!(await handle.evaluate(isTypingHere))) {
      throw new BrowserError("The page took the focus away.");
    }
    await page.keyboard.type(char);
    await new Promise((resolve) => setTimeout(resolve, NEXT_BOX_MS));
  }
}
