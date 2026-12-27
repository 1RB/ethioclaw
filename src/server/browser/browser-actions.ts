import type { Page } from "playwright-core";
import {
  act,
  getAddress,
  requireSame,
  type OnStart,
  type Output,
} from "./act-on-page";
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
import { pointAt, sayDoing } from "./doing";
import { fitValue } from "./fit-value";
import { getSiteOfUrl } from "./get-site";
import { goTo } from "./go-to";
import { hideOnPage } from "./hide-on-page";
import { isSentBySite } from "./is-sent-by-site";
import { judgePassword } from "./judge-password";
import { pressWhenReady } from "./press-when-ready";
import { readPage } from "./read-page";
import { isSigningUp, noteSignUp, noteSignUpPress } from "./sign-up";
import { tellBesides } from "./tell-besides";
import { typePrivately } from "./type-privately";
import { watchRequests } from "./watch-requests";
import {
  hasUserControl,
  requireOwnControl,
  withSession,
  type BrowserSession,
} from "./session-store";

const MAX_OPTIONS = 200;
const PRESS_LIMIT_MS = 15_000;
const AUTO_SEND_MS = 400;
const SUBMIT_LIMIT_MS = 8_000;
const BUTTON_CHECK_MS = 1_000;
/** For a press to have led to a request, if it does. */
const REACTION_MS = 300;
const QUIET_MS = 600;
const ANSWER_LIMIT_MS = 10_000;

export function openPage(key: string, url: string): Promise<Output> {
  return withSession(key, { canCreate: true }, async (session) => {
    sayDoing(session, `Opening ${new URL(url).host}`);
    // Whatever they were asked to do on the page before is over.
    session.asked = null;
    await goTo(session, url);
    const besides = await tellBesides(session);
    return { ...(await readPage(session)), ...besides };
  });
}

export function lookAtPage(key: string, from?: number): Promise<Output> {
  return withSession(key, { canCreate: false }, async (session) => {
    sayDoing(session, "Reading the page");
    const besides = await tellBesides(session);
    return { ...(await readPage(session, from)), ...besides };
  });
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

/** Adds what is to be clicked, in words that come from the page itself. */
export function describeClick(
  key: string,
  { ref, thought, isDouble, sayOk }: ClickInput,
): Promise<DescribedClick> {
  return withSession(key, { canCreate: false }, async (session) => {
    const { text } = await describeElement(session, ref);
    const { refused } = session;
    if (sayOk && refused?.element !== text) {
      throw new BrowserError(
        "Pressing that hasn't asked anything yet. Press it without `sayOk` first.",
      );
    }
    return {
      thought,
      page: getAddress(session),
      element: text,
      ref,
      ...(isDouble && { isDouble }),
      ...(sayOk && refused && { confirms: refused.says }),
      view: session.view,
    };
  });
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

const PASSWORD_CHARS = 20;
type MakePassword = NonNullable<FillInput["fields"][number]["makePassword"]>;

/** For a password that the app makes up, as long as the field has room for it. */
function describeMade(
  element: ElementDescription,
  { length = PASSWORD_CHARS, symbols = true }: MakePassword,
): PrivateField {
  const { privateKind, maxLength, text } = element;
  if (privateKind !== "password" && privateKind !== "new-password") {
    throw new BrowserError(`${text} isn't a field for a new password.`);
  }
  const room = maxLength > 0 ? Math.min(length, maxLength) : length;
  return {
    ...describePrivate(element),
    kind: "new-password",
    made: { length: room, symbols },
  };
}

/** Who sent the messages with this code that an app showed the assistant. */
type FindSenders = (code: string) => string[];

export function describeFill(
  key: string,
  { fields, submitRef, thought }: FillInput,
  findSenders: FindSenders,
): Promise<DescribedFill> {
  return withSession(key, { canCreate: false }, async (session) => {
    const described: DescribedFill["fields"] = [];
    // It can be spread over boxes, one for each digit.
    const spread = fields
      .map(({ value = "" }) => value)
      .filter(({ length }) => length === 1)
      .join("");
    const { hostname } = new URL(session.page.url());
    const getSenders = (value: string) =>
      findSenders(value.length === 1 ? spread : value.replace(/\s/g, ""));
    // Another site's code would let this one into the user's account there.
    const isOwnCode = ({ isCode, origin }: ElementDescription, value: string) =>
      isCode &&
      origin === new URL(session.page.url()).origin &&
      isSigningUp(session, hostname) &&
      getSenders(value).some((sender) => isSentBySite(sender, hostname));
    for (const { ref, value, makePassword } of fields) {
      const element = await describeElement(session, ref);
      if (makePassword) {
        const made = describeMade(element, makePassword);
        described.push({ field: element.text, value: "", ref, private: made });
        continue;
      }
      const isPrivate =
        value === undefined ||
        (element.privateKind !== null && !isOwnCode(element, value)) ||
        isCardNumber(value);
      if (!isPrivate) checkValue(element, value);
      described.push({
        field: element.text,
        value: isPrivate ? "" : value,
        ref,
        ...(isPrivate && {
          private: {
            ...describePrivate(element),
            ...(value !== undefined &&
              element.isCode && { codeFrom: getSenders(value)[0] }),
          },
        }),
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

export function clickElement(
  key: string,
  call: DescribedClick,
  onStart: OnStart,
): Promise<Output> {
  return withSession(key, { canCreate: false }, async (session) => {
    const [element] = await requireSame(session, call, [
      { ref: call.ref, text: call.element },
    ]);
    sayDoing(session, call.thought);
    if (element) await pointAt(session, element.handle);
    noteSignUpPress(session, call.element);
    onStart();
    session.press = { element: call.element, confirms: call.confirms };
    try {
      return await act(session, (page) =>
        pressWhenReady(session, page.getByRef(call.ref), {
          clickCount: call.isDouble ? 2 : 1,
          timeoutMs: PRESS_LIMIT_MS,
        }),
      );
    } finally {
      session.press = null;
    }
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
    await pressWhenReady(session, button, { timeoutMs: SUBMIT_LIMIT_MS });
  } catch (error) {
    if (error instanceof BrowserError) throw error;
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

    sayDoing(session, call.thought);
    onStart();
    if (isPrivate) session.privatePages.add(formPage);
    const watch = watchRequests(formPage, secrets);
    if (submit) session.press = { element: submit };
    try {
      const output = await act(session, async (page) => {
        for (const step of steps) {
          await pointAt(session, step.element.handle);
          requireOwnControl(session);
          await fillStep(page, step);
        }
        requireOwnControl(session);
        if (submitRef) noteSignUp(session, call);
        const hasLeft = () => session.view !== view || page.isClosed();
        if (isPrivate) await pause(AUTO_SEND_MS);
        // Many pages send a code by themselves once its last digit is there.
        const isSent = hasLeft() || (isCodeAlone(steps) && watch.hasSent());
        if (submitRef && !isSent) {
          const button = elements.at(-1);
          if (button) await pointAt(session, button.handle);
          await pressSubmit(session, submitRef, view);
        }
        if (!submitRef && !isSent) return;
        await pause(REACTION_MS);
        const isSettled = await watch.settle({
          quietMs: QUIET_MS,
          limitMs: ANSWER_LIMIT_MS,
          isDone: () => hasLeft() || hasUserControl(session),
        });
        requireOwnControl(session);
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
      const site = getSiteOfUrl(call.page);
      if (passwordAccepted && site) session.storage.signedIn.add(site);
      return passwordAccepted === null
        ? output
        : { ...output, passwordAccepted };
    } finally {
      session.press = null;
      watch.stop();
    }
  });
}
