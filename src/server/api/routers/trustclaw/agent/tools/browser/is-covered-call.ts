import { browserCall } from "~/server/browser/browser-call.schema";
import { describeElement } from "~/server/browser/describe-element";
import { describeFocus } from "~/server/browser/describe-focus";
import {
  describePoint,
  isNamed,
  type Point,
} from "~/server/browser/describe-point";
import { drawAround } from "~/server/browser/draw-around";
import {
  isCoveredBySite,
  type SiteAction,
  type SiteTarget,
} from "~/server/browser/is-covered-by-site";
import type { BrowserSession } from "~/server/browser/session-store";
import type { AiBudget } from "../../../ai-limit/ai-budget";
import type { GateContext } from "../../approvals/gate-context";

interface CoveredCallParams {
  sessionKey: string;
  guard: GateContext["guard"];
  budget: AiBudget;
}

interface Target {
  kind: "type" | "press";
  locate: (session: BrowserSession) => Promise<SiteTarget[]>;
  /** Where to look if the page has no words for it. */
  place?: Point;
  typed?: SiteAction["typed"];
}

const atRefs =
  (refs: string[]): Target["locate"] =>
  (session) =>
    Promise.all(refs.map((ref) => describeElement(session, ref)));

function getTarget(toolName: string, input: unknown): Target | null {
  const parsed = browserCall.safeParse({ toolName, input });
  if (!parsed.success) return null;
  const call = parsed.data;
  switch (call.toolName) {
    case "browser_open":
      return null;
    case "browser_upload":
      // A page gets the whole file at once, so each one is agreed to by name.
      return null;
    case "browser_click":
      // A page asks before what can't be undone, so the user hears it too.
      return call.input.confirms
        ? null
        : { kind: "press", locate: atRefs([call.input.ref]) };
    case "browser_fill": {
      const { fields, submitRef } = call.input;
      return {
        kind: submitRef ? "press" : "type",
        locate: atRefs([
          ...fields.map(({ ref }) => ref),
          ...(submitRef ? [submitRef] : []),
        ]),
      };
    }
    case "browser_click_at": {
      const { x, y } = call.input;
      return {
        kind: "press",
        locate: async (session) => [await describePoint(session, { x, y })],
        place: { x, y },
      };
    }
    case "browser_drag": {
      const { x, y, toX, toY } = call.input;
      return {
        kind: "press",
        locate: async (session) => [
          await describePoint(session, { x, y }),
          await describePoint(session, { x: toX, y: toY }),
        ],
        place: { x, y },
      };
    }
    case "browser_type": {
      const { x, y, text, pressEnter } = call.input;
      const place = x === undefined || y === undefined ? null : { x, y };
      return {
        kind: pressEnter || /[\r\n]/.test(text) ? "press" : "type",
        locate: async (session) => [
          place
            ? await describePoint(session, place)
            : await describeFocus(session),
        ],
        ...(place && { place }),
        typed: pressEnter ? `${text}, then Enter` : text,
      };
    }
    case "browser_key":
      return {
        kind: "press",
        locate: async (session) => [await describeFocus(session)],
        typed: { key: call.input.key, times: call.input.times ?? 1 },
      };
  }
}

/** After one yes on a site, more of the same there doesn't ask again. */
export async function isCoveredCall(
  toolName: string,
  input: unknown,
  { sessionKey, guard, budget }: CoveredCallParams,
): Promise<boolean> {
  const target = getTarget(toolName, input);
  if (!target) return false;
  const { kind, locate, place, typed } = target;
  let hasWords = true;
  return isCoveredBySite({
    key: sessionKey,
    guard,
    budget,
    kind,
    typed,
    locate: async (session) => {
      const found = await locate(session);
      hasWords = found.every(isNamed);
      return found;
    },
    draw: async (session) =>
      place && !hasWords ? drawAround(session, place) : null,
  });
}
