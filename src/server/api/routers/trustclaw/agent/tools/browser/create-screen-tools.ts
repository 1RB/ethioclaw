import { zodSchema } from "ai";
import type { ToolExecutionOptions, ToolSet } from "ai";
import moment from "moment";
import {
  clickAtInput,
  dragInput,
  hoverInput,
  keyInput,
  screenshotInput,
  scrollInput,
  typeInput,
  type HoverInput,
  type KeyInput,
  type ScreenshotInput,
  type ScrollInput,
} from "~/server/browser/browser-call.schema";
import { hover, lookAtScreen, scroll } from "~/server/browser/move-around";
import { runBrowserCall } from "~/server/browser/run-browser-call";
import { savePicture } from "~/server/browser/save-picture";
import {
  describeClickAt,
  describeDrag,
  describeKey,
  describeType,
} from "~/server/browser/visual-actions";
import type { GateContext } from "../../approvals/gate-context";
import type { PictureShelf } from "./create-picture-shelf";

/** These only move around a page, unless something that takes them has the focus. */
const MOVES =
  /^(Escape|(Shift\+)?Tab|Arrow(Up|Down|Left|Right)|Page(Up|Down)|Home|End)$/;
const TAKES_KEYS = /^(field|slider|spinbutton|radio|combobox|listbox|option) /;

type Result = Record<string, unknown>;

interface ScreenToolsParams {
  context: GateContext;
  sessionKey: string;
  shelf: PictureShelf;
  /** Runs something that changes nothing, and answers with what went wrong if so. */
  look: (
    options: ToolExecutionOptions,
    work: () => Promise<Result>,
  ) => Promise<Result>;
  /** Runs something through the gate, after the page's own words were added. */
  ask: (
    toolName: string,
    options: ToolExecutionOptions,
    describe: () => Promise<Result & { view: string }>,
  ) => Promise<Result>;
}

/** For pages whose outline isn't enough: seeing them, and using them by place. */
export function createScreenTools({
  context: { instanceId, guard },
  sessionKey,
  shelf: { toModelOutput },
  look,
  ask,
}: ScreenToolsParams): ToolSet {
  return {
    browser_screenshot: {
      description:
        "See the open page as a picture. For maps, drawings, charts and widgets that the outline doesn't show, or with `send` to show it to the user. Places in it are the x and y that the other tools take",
      inputSchema: zodSchema(screenshotInput),
      toModelOutput,
      execute: ({ send, isWhole }: ScreenshotInput, options) =>
        look(options, async () => {
          const seen = await lookAtScreen(sessionKey, { isWhole });
          if (!send) return seen;
          const file = await savePicture(sessionKey, instanceId, {
            pictureId: String(seen.pictureId),
            name: `Screenshot ${moment().format("YYYY-MM-DD HH.mm.ss")}.jpg`,
          });
          return {
            ...seen,
            sent: true,
            ...file,
            note: `The user sees this picture in the conversation now, so don't add a link to it. ${String(seen.note)}`,
          };
        }),
    },
    browser_scroll: {
      description: "Scroll the open page, and see it",
      inputSchema: zodSchema(scrollInput),
      toModelOutput,
      execute: (input: ScrollInput, options) =>
        look(options, () => scroll(sessionKey, input)),
    },
    browser_hover: {
      description:
        "Hold the pointer over something without pressing, such as to open a menu, and see the page",
      inputSchema: zodSchema(hoverInput),
      toModelOutput,
      execute: (input: HoverInput, options) =>
        look(options, () => hover(sessionKey, input)),
    },
    browser_click_at: {
      description:
        "Click a place in the last screenshot. Only for what has no ref in the outline. May need the user's approval",
      inputSchema: zodSchema(clickAtInput),
      toModelOutput,
      execute: (input: typeof clickAtInput._type, options) =>
        ask("browser_click_at", options, () =>
          describeClickAt(sessionKey, input),
        ),
    },
    browser_drag: {
      description:
        "Drag from one place in the last screenshot to another, such as a slider or a card on a board. May need the user's approval",
      inputSchema: zodSchema(dragInput),
      toModelOutput,
      execute: (input: typeof dragInput._type, options) =>
        ask("browser_drag", options, () => describeDrag(sessionKey, input)),
    },
    browser_type: {
      description:
        "Type into what has the focus, or into a place in the last screenshot. Only for what browser_fill can't fill in, and never for anything private. May need the user's approval",
      inputSchema: zodSchema(typeInput),
      toModelOutput,
      execute: (input: typeof typeInput._type, options) =>
        ask("browser_type", options, () => describeType(sessionKey, input)),
    },
    browser_key: {
      description:
        "Press a key or a shortcut on the open page. May need the user's approval",
      inputSchema: zodSchema(keyInput),
      toModelOutput,
      execute: async (input: KeyInput, options) => {
        if (guard === "none" && MOVES.test(input.key)) {
          const seen = await look(options, async () => {
            const call = await describeKey(sessionKey, input);
            if (TAKES_KEYS.test(call.element)) return { isGated: true };
            const { output } = await runBrowserCall(sessionKey, {
              toolName: "browser_key",
              input: call,
            });
            return output;
          });
          if (!seen.isGated) return seen;
        }
        return ask("browser_key", options, () =>
          describeKey(sessionKey, input),
        );
      },
    },
  };
}
