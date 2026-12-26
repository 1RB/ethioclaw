import type { Page } from "playwright-core";
import { BrowserError } from "./browser-error";

const LOOKUP_LIMIT_MS = 5_000;

export interface ElementDescription {
  /** Such as `button "Book" in "Room 12, 40 USD Book"`, for the card. */
  text: string;
  tag: string;
  type: string;
  /** Where a real link leads, or null. */
  href: string | null;
  /** The labels of a menu's options. */
  options: string[];
  /** Asks for a password, a card or a code, which nobody may give us. */
  isSecret: boolean;
}

/** Throws if the ref isn't on the page any more. */
export async function describeElement(
  page: Page,
  ref: string,
): Promise<ElementDescription> {
  try {
    return await page.getByRef(ref).evaluate(
      (element) => {
        const clean = (text: string | null | undefined, max: number) =>
          (text ?? "").replace(/\s+/g, " ").trim().slice(0, max);
        const tag = element.tagName.toLowerCase();
        const type = (element.getAttribute("type") ?? "").toLowerCase();
        const labels =
          "labels" in element
            ? [...((element as HTMLInputElement).labels ?? [])].map(
                (label) => label.textContent ?? "",
              )
            : [];
        const isButton =
          tag === "input" && ["submit", "button", "reset"].includes(type);
        const isField = ["input", "textarea", "select"].includes(tag);
        const names = [
          element.getAttribute("aria-label"),
          labels.join(" "),
          isButton ? (element as HTMLInputElement).value : "",
          element.getAttribute("placeholder"),
          isField ? "" : (element as HTMLElement).innerText,
          element.getAttribute("title"),
          element.getAttribute("name"),
        ].map((text) => clean(text, 80));
        const name = names.find((text) => text !== "") ?? "";
        const anchor = element.closest("a[href]");
        const href = anchor ? (anchor as HTMLAnchorElement).href : null;
        const kind = anchor
          ? "link"
          : tag === "button" || isButton
            ? "button"
            : (element.getAttribute("role") ??
              (["checkbox", "radio", "file"].includes(type)
                ? type
                : isField
                  ? "field"
                  : "element"));
        // Tells one "Book" from the next one.
        const around = element.closest(
          "tr, li, article, [role=row], [role=listitem]",
        );
        const place = clean((around as HTMLElement | null)?.innerText, 100);
        const hints = [...names, element.id, element.getAttribute("name")]
          .join(" ")
          .toLowerCase();
        return {
          text: `${kind} "${name}"${place && place !== name ? ` in "${place}"` : ""}`,
          tag,
          type,
          href: href && /^https?:/.test(href) ? href : null,
          options:
            tag === "select"
              ? [...(element as HTMLSelectElement).options].map((option) =>
                  clean(option.label, 200),
                )
              : [],
          isSecret:
            isField &&
            !isButton &&
            (type === "password" ||
              /(^|\s)(cc-|current-password|new-password|one-time-code)/.test(
                element.getAttribute("autocomplete") ?? "",
              ) ||
              /pass(word|code|phrase)|card.?(number|no\b)|cardnumber|\bcv[vc]2?\b|security code|\botp\b|one.?time.?(code|password)|verification.?code|\bpin\b/.test(
                hints,
              )),
        };
      },
      undefined,
      { timeout: LOOKUP_LIMIT_MS },
    );
  } catch {
    throw new BrowserError(
      `Nothing on the page has the ref ${ref} now. Look at the page again.`,
    );
  }
}
