import type { ElementHandle, Frame } from "playwright-core";
import { withTimeout } from "~/server/with-timeout";
import { BrowserError } from "./browser-error";
import {
  getPrivateKind,
  isCodeField,
  type ElementHints,
} from "./get-private-kind";
import { hideOnPage } from "./hide-on-page";
import { refusePersonCheck } from "./person-check";
import type { BrowserSession } from "./session-store";

const LOOKUP_LIMIT_MS = 5_000;
const MAX_NAME = 80;
const MAX_PLACE = 100;

export interface ElementDescription {
  /** This very element. A page that was replaced doesn't have it any more. */
  handle: ElementHandle<Node>;
  /** Such as `button "Book" in "Room 12, 40 USD Book"`, for the card. */
  text: string;
  tag: string;
  type: string;
  /** Where a real link leads, or null. */
  href: string | null;
  /** The labels of a menu's options. */
  options: string[];
  maxLength: number;
  /** What only the user may type into it, or null. */
  privateKind: ReturnType<typeof getPrivateKind>;
  /** It takes a code that was sent, such as by email. */
  isCode: boolean;
  /** The site the field belongs to, as the browser itself says. */
  origin: string;
  /** The site of the page around it, if that is another one. */
  within: string | null;
  /** What the site says that a keyboard could offer, or an empty text. */
  autofill: string;
}

const clean = (text: string) => text.replace(/\s+/g, " ").trim();

function getOrigin(frame: Frame): string {
  const { protocol, origin } = new URL(frame.url());
  // A frame without an address of its own belongs to whoever filled it.
  return /^https?:$/.test(protocol) ? origin : "";
}

/** Never asks the page, which could name any site to get what is typed there. */
function getSites(frame: Frame): Pick<ElementDescription, "origin" | "within"> {
  const origin = getOrigin(frame);
  const others: string[] = [];
  for (let at = frame.parentFrame(); at; at = at.parentFrame()) {
    if (getOrigin(at) !== origin) others.push(getOrigin(at));
  }
  // The outermost one is what the user knows the page as.
  return { origin, within: others.at(-1) ?? null };
}

/** What the page says about an element. It can say anything. */
function readElement(node: Node) {
  const MAX_CHARS = 2_000;
  const element = node as HTMLElement;
  const get = (name: string) => element.getAttribute(name) ?? "";
  const tag = element.tagName.toLowerCase();
  const field = element as HTMLInputElement;
  const labels =
    "labels" in element
      ? [...(field.labels ?? [])].map((label) => label.textContent ?? "")
      : [];
  const isField = ["input", "textarea", "select"].includes(tag);
  const around = element.closest<HTMLElement>(
    "tr, li, article, [role=row], [role=listitem]",
  );
  return {
    tag,
    type: get("type").toLowerCase(),
    role: get("role"),
    id: element.id,
    name: get("name"),
    autocomplete: get("autocomplete"),
    maxLength: isField ? (field.maxLength ?? -1) : -1,
    href: element.closest<HTMLAnchorElement>("a[href]")?.href ?? "",
    value: isField ? "" + field.value : "",
    texts: [
      get("aria-label"),
      labels.join(" "),
      get("placeholder"),
      isField ? "" : element.innerText,
      get("title"),
    ].map((text) => (text ?? "").slice(0, MAX_CHARS)),
    place: (around?.innerText ?? "").slice(0, MAX_CHARS),
    options:
      tag === "select"
        ? [...(element as HTMLSelectElement).options].map(({ label }) =>
            label.replace(/\s+/g, " ").trim(),
          )
        : [],
  };
}

function describeText(
  found: ReturnType<typeof readElement>,
  isButton: boolean,
  hide: (text: string) => string,
): string {
  const { tag, type, role, href, name, value, texts, place } = found;
  const names = [...texts, isButton ? value : "", name];
  // Hidden before it is cut, which could leave half of a password.
  const best =
    names
      .map((text) => clean(hide(text)).slice(0, MAX_NAME))
      .find((text) => text !== "") ?? "";
  const isField = ["input", "textarea", "select"].includes(tag);
  const kind = href
    ? "link"
    : tag === "button" || isButton
      ? "button"
      : role ||
        (["checkbox", "radio", "file"].includes(type)
          ? type
          : isField
            ? "field"
            : "element");
  // Tells one "Book" from the next one.
  const row = clean(hide(place)).slice(0, MAX_PLACE);
  return `${kind} "${best}"${row && row !== best ? ` in "${row}"` : ""}`;
}

export async function describeHandle(
  session: BrowserSession,
  handle: ElementHandle<Node>,
): Promise<ElementDescription> {
  const frame = await handle.ownerFrame();
  if (!frame) throw new Error("The element has no page");
  const inner = await handle.contentFrame();
  refusePersonCheck([frame, inner]);
  const found = await handle.evaluate(readElement);
  const { tag, type, href, options, maxLength } = found;
  const isButton =
    tag === "input" && ["submit", "button", "reset", "image"].includes(type);
  const hints: ElementHints = {
    ...found,
    isTyped:
      ["input", "textarea", "select"].includes(tag) &&
      !isButton &&
      !["checkbox", "radio", "file"].includes(type),
  };
  return {
    handle,
    text: describeText(found, isButton, (text) => hideOnPage(session, text)),
    tag,
    type,
    href: /^https?:/.test(href) ? href : null,
    options,
    maxLength,
    privateKind: getPrivateKind(hints),
    isCode: isCodeField(hints),
    ...getSites(frame),
    autofill:
      /(?:one-time-code|cc-(?:number|csc|exp-month|exp-year|exp|name))$/.exec(
        found.autocomplete,
      )?.[0] ?? "",
  };
}

/** Throws if the ref isn't on the page any more. */
export async function describeElement(
  session: BrowserSession,
  ref: string,
): Promise<ElementDescription> {
  const look = async () =>
    describeHandle(
      session,
      await session.page
        .getByRef(ref)
        .elementHandle({ timeout: LOOKUP_LIMIT_MS }),
    );
  try {
    return await withTimeout(look(), LOOKUP_LIMIT_MS * 2, "It doesn't answer");
  } catch (error) {
    if (error instanceof BrowserError) throw error;
    throw new BrowserError(
      `Nothing on the page has the ref ${ref} now. Look at the page again.`,
    );
  }
}
