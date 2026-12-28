import type { Page } from "playwright-core";
import { withTimeout } from "~/server/with-timeout";
import type { ElementDescription } from "./describe-element";
import { getPrivateKind } from "./get-private-kind";

const CHECK_MS = 3_000;

/** Whether the page has a field for a password, but not one for a code. */
export async function asksForPassword(page: Page): Promise<boolean> {
  const fields = await page
    .locator("input[type=password]:visible")
    .evaluateAll((all) =>
      (all as HTMLInputElement[]).map((field) => ({
        type: "password",
        id: field.id,
        name: field.name,
        autocomplete: field.autocomplete,
        texts: [
          field.getAttribute("aria-label") ?? "",
          field.placeholder,
          ...[...(field.labels ?? [])].map((label) => label.textContent ?? ""),
        ],
        isTyped: true,
      })),
    );
  return fields.some((field) => getPrivateKind(field) !== "other");
}

type FieldState = "gone" | "invalid" | "emptied" | "filled";

async function getState({ handle }: ElementDescription): Promise<FieldState> {
  return handle
    .evaluate((node): FieldState => {
      const field = node as HTMLInputElement;
      if (!field.isConnected || field.getClientRects().length === 0) {
        return "gone";
      }
      if (field.getAttribute("aria-invalid") === "true") return "invalid";
      return field.value === "" ? "emptied" : "filled";
    })
    .catch(() => "gone");
}

interface Attempt {
  page: Page;
  /** The field that the password went into. */
  field: ElementDescription;
  isNew: boolean;
  /** Another document is shown than the one with the form. */
  hasLeft: boolean;
  wasRefused: boolean;
}

/**
 * Whether the site took a password. Null when that isn't clear, since a wrong
 * guess would throw away a good one, or keep a bad one.
 */
async function judge({
  page,
  field,
  isNew,
  hasLeft,
  wasRefused,
}: Attempt): Promise<boolean | null> {
  if (wasRefused) return false;
  if (hasLeft) {
    if (!(await asksForPassword(page))) return true;
    // Settings often show the same form again after a change that worked.
    return isNew ? null : false;
  }
  const state = await getState(field);
  if (state === "invalid") return false;
  if (state === "gone") return (await asksForPassword(page)) ? null : true;
  if (state === "emptied") return isNew;
  return null;
}

export function judgePassword(attempt: Attempt): Promise<boolean | null> {
  return withTimeout(judge(attempt), CHECK_MS, "The page doesn't answer").catch(
    () => null,
  );
}
