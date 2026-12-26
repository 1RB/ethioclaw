import type { Page } from "playwright-core";
import { BrowserError } from "./browser-error";
import {
  privateField,
  type ClickInput,
  type DescribedClick,
  type DescribedFill,
  type FillInput,
  type PrivateField,
  type TypedSecret,
} from "./browser-call.schema";
import { checkValue, isCardNumber, YES } from "./check-value";
import { describeElement, type ElementDescription } from "./describe-element";
import { fitValue } from "./fit-value";
import { hideOnPage } from "./hide-on-page";
import { judgePassword } from "./judge-password";
import { readPage } from "./read-page";
import { typePrivately } from "./type-privately";
import { watchRequests } from "./watch-requests";
import { showPage, withSession, type BrowserSession } from "./session-store";

const NAVIGATION_LIMIT_MS = 30_000;
const MAX_OPTIONS = 200;
const AUTO_SEND_MS = 400;
const SUBMIT_LIMIT_MS = 8_000;
const BUTTON_CHECK_MS = 1_000;
/** For a press to have led to a request, if it does. */
const REACTION_MS = 300;
const QUIET_MS = 600;
const ANSWER_LIMIT_MS = 10_000;
/** For a click to open a tab, if it does. */
const NEW_TAB_MS = 700;

type Output = Record<string, unknown>;

async function goTo(session: BrowserSession, url: string): Promise<void> {
  const { context } = session;
  const { protocol, username, password } = new URL(url);
  if (!/^https?:$/.test(protocol) || username || password) {
    throw new BrowserError("Only http and https addresses can be opened.");
  }
  // In a tab of its own, since the one before may hang for good.
  const page = await context.newPage();
  showPage(session, page);
  for (const other of context.pages()) {
    if (other !== page) other.close().catch(() => undefined);
  }
  try {
    await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: NAVIGATION_LIMIT_MS,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "";
    if (reason.includes("ERR_TUNNEL_CONNECTION_FAILED")) {
      throw new BrowserError("That site doesn't exist or can't be opened.");
    }
    if (reason.includes("Download is starting")) {
      throw new BrowserError("That is a file to download, not a page.");
    }
    throw new BrowserError("The page didn't load.");
  }
}

/** Does something on the page, and goes on in the tab it opened, if any. */
async function act(
  session: BrowserSession,
  work: (page: Page) => Promise<void>,
): Promise<Output> {
  const { page, context } = session;
  const before = new Set(context.pages());
  await work(page);
  await new Promise((resolve) => setTimeout(resolve, NEW_TAB_MS));
  const opened = context.pages().find((other) => !before.has(other));
  if (opened) {
    await opened.waitForLoadState("domcontentloaded").catch(() => undefined);
  }
  const shown = [opened, page, ...context.pages()].find(
    (candidate) => candidate && !candidate.isClosed(),
  );
  if (shown) showPage(session, shown);
  try {
    return await readPage(session);
  } catch {
    // The action itself went through.
    return {
      successful: true,
      note: "This was done, but the page after it couldn't be read. Look at it again.",
    };
  }
}

export function openPage(key: string, url: string): Promise<Output> {
  return withSession(key, { canCreate: true }, async (session) => {
    await goTo(session, url);
    return readPage(session);
  });
}

export function lookAtPage(key: string, from?: number): Promise<Output> {
  return withSession(key, { canCreate: false }, (session) =>
    readPage(session, from),
  );
}

export interface LinkTarget {
  url: string;
  /** What the link says. */
  text: string;
}

/** Where a link leads. Going there doesn't press it, so nothing else happens. */
export function findLink(key: string, ref: string): Promise<LinkTarget> {
  return withSession(key, { canCreate: false }, async (session) => {
    const { href, text } = await describeElement(session, ref);
    if (!href) {
      throw new BrowserError(`${text} isn't a link. Use browser_click for it.`);
    }
    if (hideOnPage(session, href) !== href) {
      throw new BrowserError(
        "That address has something private in it. Use browser_click for it.",
      );
    }
    return { url: href, text };
  });
}

/** Without what the user typed privately. */
function getAddress(session: BrowserSession): string {
  return hideOnPage(session, session.page.url());
}

/** Adds what is to be clicked, in words that come from the page itself. */
export function describeClick(
  key: string,
  { ref, thought }: ClickInput,
): Promise<DescribedClick> {
  return withSession(key, { canCreate: false }, async (session) => ({
    thought,
    page: getAddress(session),
    element: (await describeElement(session, ref)).text,
    ref,
    view: session.view,
  }));
}

/** Throws if the user can't type a value for this on the card. */
function describePrivate({
  text,
  tag,
  type,
  options,
  privateKind,
  origin,
  within,
  autofill,
}: ElementDescription): PrivateField {
  if (
    !["input", "textarea", "select"].includes(tag) ||
    ["checkbox", "radio", "file"].includes(type)
  ) {
    throw new BrowserError(`${text} needs a value.`);
  }
  if (!origin.startsWith("https://")) {
    throw new BrowserError(
      `This page isn't encrypted, so nothing private can be typed into ${text}. Tell the user.`,
    );
  }
  return {
    kind: privateKind ?? "other",
    origin,
    ...(within !== null && { within: within || "an unknown page" }),
    ...(autofill && { autofill }),
    picker: privateField.shape.picker.parse(type),
    ...(tag === "select" && { options: options.slice(0, MAX_OPTIONS) }),
  };
}

export function describeFill(
  key: string,
  { fields, submitRef, thought }: FillInput,
): Promise<DescribedFill> {
  return withSession(key, { canCreate: false }, async (session) => {
    const described: DescribedFill["fields"] = [];
    for (const { ref, value } of fields) {
      const element = await describeElement(session, ref);
      const isPrivate =
        value === undefined ||
        element.privateKind !== null ||
        isCardNumber(value);
      if (!isPrivate) checkValue(element, value);
      described.push({
        field: element.text,
        value: isPrivate ? "" : value,
        ref,
        ...(isPrivate && { private: describePrivate(element) }),
      });
    }
    return {
      thought,
      page: getAddress(session),
      fields: described,
      ...(submitRef && {
        submit: (await describeElement(session, submitRef)).text,
        submitRef,
      }),
      view: session.view,
    };
  });
}

/**
 * What was approved has to be what is there now. Returns those elements, in the
 * same order.
 */
async function requireSame(
  session: BrowserSession,
  asked: { page: string; view: string },
  elements: Array<{ ref: string; text: string }>,
): Promise<ElementDescription[]> {
  const changed = new BrowserError(
    "The page has changed since, so nothing was done. Look at it again.",
  );
  // Something they typed since is hidden by now, and can be part of a label.
  const hide = (text: string) => hideOnPage(session, text);
  if (getAddress(session) !== hide(asked.page) || session.view !== asked.view) {
    throw changed;
  }
  const found: ElementDescription[] = [];
  for (const { ref, text } of elements) {
    const element = await describeElement(session, ref);
    if (element.text !== hide(text)) throw changed;
    found.push(element);
  }
  return found;
}

/** Told right before something on the page changes. */
type OnStart = () => void;

export function clickElement(
  key: string,
  call: DescribedClick,
  onStart: OnStart,
): Promise<Output> {
  return withSession(key, { canCreate: false }, async (session) => {
    await requireSame(session, call, [{ ref: call.ref, text: call.element }]);
    onStart();
    return act(session, (page) => page.getByRef(call.ref).click());
  });
}

interface FillStep {
  ref: string;
  value: string;
  element: ElementDescription;
  isPrivate: boolean;
}

/** What goes where. Throws if it isn't the site that the card named. */
function planStep(
  element: ElementDescription,
  { ref, value, private: asked }: DescribedFill["fields"][number],
  secret: string | undefined,
): FillStep {
  // Checked again, since the values can be changed on the card.
  if (!asked) {
    checkValue(element, value);
    return { ref, value, element, isPrivate: false };
  }
  if (!secret) throw new BrowserError("A private field was left empty.");
  const isSameSite =
    element.origin === asked.origin &&
    (element.within ?? undefined) === asked.within;
  if (!isSameSite) {
    throw new BrowserError("The field belongs to another site now.");
  }
  if (element.tag === "select" && !element.options.includes(secret)) {
    throw new BrowserError("The option they chose isn't there any more.");
  }
  return { ref, value: fitValue(element, secret), element, isPrivate: true };
}

async function fillStep(
  page: Page,
  { ref, value, element, isPrivate }: FillStep,
): Promise<void> {
  if (isPrivate) return typePrivately(page, element, value);
  const target = page.getByRef(ref);
  if (element.tag === "select") await target.selectOption({ label: value });
  else if (element.type === "radio") await target.check();
  else if (element.type === "checkbox") {
    await target.setChecked(YES.test(value));
  } else await target.fill(value);
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A code and nothing else, as opposed to a payment or a sign-in. */
function isCodeAlone(steps: FillStep[]): boolean {
  return (
    steps.every(({ isPrivate }) => isPrivate) &&
    /^\d{4,8}$/.test(steps.map(({ value }) => value).join(""))
  );
}

function waitForDocument(page: Page): Promise<void> {
  return page
    .waitForLoadState("domcontentloaded", { timeout: SUBMIT_LIMIT_MS })
    .catch(() => undefined);
}

/** A button that is gone or can't be pressed any more means it was sent. */
async function pressSubmit(
  session: BrowserSession,
  ref: string,
  view: string,
): Promise<void> {
  const button = session.page.getByRef(ref);
  try {
    await button.click({ timeout: SUBMIT_LIMIT_MS });
  } catch (error) {
    if (session.view !== view) return;
    const isThere = await button
      .isEnabled({ timeout: BUTTON_CHECK_MS })
      .catch(() => false);
    if (isThere) throw error;
  }
}

/** Of all private values, and the one that is a code spread over fields. */
function noteSecrets(
  { secrets }: BrowserSession,
  { fields }: DescribedFill,
  typed: TypedSecret[],
): string[] {
  const sites = fields.flatMap(({ private: asked }) =>
    asked ? [asked.origin, asked.within ?? asked.origin] : [],
  );
  const values = typed.map(({ value }) => value);
  const all = [...values, values.join("")].filter(Boolean);
  for (const value of all) {
    secrets.set(value, new Set([...(secrets.get(value) ?? []), ...sites]));
  }
  return all;
}

export function fillFields(
  key: string,
  call: DescribedFill,
  typed: TypedSecret[],
  onStart: OnStart,
): Promise<Output> {
  const { fields, submit, submitRef } = call;
  return withSession(key, { canCreate: false }, async (session) => {
    const { view, page: formPage } = session;
    const elements = await requireSame(session, call, [
      ...fields.map(({ ref, field }) => ({ ref, text: field })),
      ...(submitRef && submit ? [{ ref: submitRef, text: submit }] : []),
    ]);
    const secrets = noteSecrets(session, call, typed);
    const steps = fields.flatMap((field, index) => {
      const secret = typed.find((item) => item.field === index)?.value;
      const element = elements[index];
      return element ? [planStep(element, field, secret)] : [];
    });
    const isPrivate = steps.some((step) => step.isPrivate);
    const newPassword = fields.findIndex(
      ({ private: asked }) => asked?.kind === "new-password",
    );
    const passwordField =
      steps[
        newPassword >= 0
          ? newPassword
          : fields.findIndex(({ private: asked }) => asked?.kind === "password")
      ]?.element;
    let passwordAccepted: boolean | null = null;

    onStart();
    if (isPrivate) session.privatePages.add(formPage);
    const watch = watchRequests(formPage, secrets);
    try {
      const output = await act(session, async (page) => {
        for (const step of steps) await fillStep(page, step);
        const hasLeft = () => session.view !== view || page.isClosed();
        if (isPrivate) await pause(AUTO_SEND_MS);
        // Many pages send a code by themselves once its last digit is there.
        const isSent = hasLeft() || (isCodeAlone(steps) && watch.hasSent());
        if (submitRef && !isSent) await pressSubmit(session, submitRef, view);
        if (!submitRef && !isSent) return;
        await pause(REACTION_MS);
        const isSettled = await watch.settle({
          quietMs: QUIET_MS,
          limitMs: ANSWER_LIMIT_MS,
          isDone: hasLeft,
        });
        if (!passwordField || !isSettled || page.isClosed()) return;
        if (hasLeft()) await waitForDocument(page);
        passwordAccepted = await judgePassword({
          page,
          field: passwordField,
          isNew: newPassword >= 0,
          hasLeft: hasLeft(),
          wasRefused: watch.wasRefused(),
        });
      });
      return passwordAccepted === null
        ? output
        : { ...output, passwordAccepted };
    } finally {
      watch.stop();
    }
  });
}
