import type { ElementHandle } from "playwright-core";
import { withTimeout } from "~/server/with-timeout";
import { BrowserError } from "../browser-error";
import { findHandle, type Point } from "../describe-point";
import type { BrowserSession } from "../session-store";
import { endTyping, noteTyping } from "../user-typing";
import { pagePicker, type PagePicker } from "./page-picker.schema";

const LOOK_MS = 2_000;
const PICK_MS = 5_000;

export interface OpenPicker {
  shown: PagePicker;
  field: ElementHandle<Element>;
}

/** Runs in the page. Null for everything that the page draws by itself. */
function readPicker(element: Element) {
  const MAX_OPTIONS = 400;
  const MAX_CHARS = 120;
  const cut = (text: string) =>
    text.replace(/\s+/g, " ").trim().slice(0, MAX_CHARS);
  if (element.matches(":disabled")) return null;
  const field = element as HTMLInputElement | HTMLSelectElement;
  const label = cut(
    element.getAttribute("aria-label") ??
      [...(field.labels ?? [])]
        .map(({ childNodes }) =>
          // Without the options of a menu that stands in its label.
          [...childNodes]
            .filter((node) => !node.contains(element))
            .map(({ textContent }) => textContent)
            .join(" "),
        )
        .join(" "),
  );
  if (element.tagName === "SELECT") {
    const menu = element as HTMLSelectElement;
    if (menu.multiple || menu.size > 1) return null;
    return {
      kind: "choice",
      label,
      options: [...menu.options].slice(0, MAX_OPTIONS).map((option) => ({
        text: cut(option.label || option.text),
        isDisabled: option.disabled || option.matches("optgroup:disabled *"),
      })),
      selected: menu.selectedIndex,
    };
  }
  if (element.tagName !== "INPUT") return null;
  const { type, value, min, max, readOnly } = element as HTMLInputElement;
  return readOnly ? null : { kind: "calendar", label, type, value, min, max };
}

/**
 * Whether a menu or a date field is at this place. A click would open a window that
 * nobody sees and that swallows the next click, so it only gets the focus.
 */
export async function openPicker(
  session: BrowserSession,
  point: Point,
): Promise<boolean> {
  const look = async () => {
    const field = await findHandle(session, point);
    const found = pagePicker.safeParse(await field.evaluate(readPicker));
    if (!found.success) return false;
    await field.focus();
    session.picker = { shown: found.data, field };
    return true;
  };
  return withTimeout(look(), LOOK_MS, "The page doesn't answer").catch(
    () => false,
  );
}

/** Sets what they chose. Null closes it without a choice. */
export async function pick(
  session: BrowserSession,
  value: string | null,
): Promise<void> {
  const { picker } = session;
  session.picker = null;
  if (value === null) return;
  if (!picker) throw new BrowserError("The page has changed. Tap it again.");
  const { shown, field } = picker;
  if (shown.kind === "choice") {
    await field.selectOption({ index: Number(value) }, { timeout: PICK_MS });
    return;
  }
  await field.fill(value, { timeout: PICK_MS });
  // Such as the day they were born.
  if (value) await noteTyping(session, value);
  endTyping(session);
}
