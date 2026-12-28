import type { ElementHandle } from "playwright-core";
import { withTimeout } from "~/server/with-timeout";
import { hideOnPage } from "./hide-on-page";
import type { BrowserSession } from "./session-store";

const LIMIT_MS = 5_000;

export interface Surroundings {
  address: string;
  title: string;
  headings: string[];
  /** The form, dialog or section around each element, in its own words. */
  around: string[];
}

function readHeadings(): string[] {
  return [...document.querySelectorAll<HTMLElement>("h1, h2, h3, legend")]
    .filter((heading) => heading.offsetParent !== null)
    .slice(0, 15)
    .map(({ innerText }) => innerText.replace(/\s+/g, " ").trim().slice(0, 120))
    .filter(Boolean);
}

function readAround(node: Node): string {
  const element = node instanceof Element ? node : node.parentElement;
  const around = element?.closest<HTMLElement>(
    "dialog, [role=dialog], [role=alertdialog], form, section, article",
  );
  const text = (around?.innerText ?? "").replace(/\s+/g, " ").trim();
  // The end is where the total and the small print stand.
  return text.length > 1_600
    ? `${text.slice(0, 800)} … ${text.slice(-800)}`
    : text;
}

/** What the page says around some elements, without what they typed privately. */
export async function readSurroundings(
  session: BrowserSession,
  handles: ElementHandle<Node>[],
): Promise<Surroundings> {
  const { page } = session;
  const hide = (text: string) => hideOnPage(session, text);
  const [title, headings, around] = await withTimeout(
    Promise.all([
      page.title(),
      page.evaluate(readHeadings),
      Promise.all(handles.map((handle) => handle.evaluate(readAround))),
    ]),
    LIMIT_MS,
    "The page doesn't answer",
  );
  return {
    address: hide(page.url()).slice(0, 300),
    title: hide(title).slice(0, 200),
    headings: headings.map(hide),
    around: [...new Set(around.map(hide))].filter(Boolean).slice(0, 4),
  };
}
