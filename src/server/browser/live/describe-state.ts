import {
  getScope,
  hasUserControl,
  type BrowserSession,
} from "../session-store";
import type { LiveState } from "./live-event.schema";

export const STARTING: LiveState = {
  type: "state",
  state: "starting",
  session: null,
  url: "",
  title: "",
  control: "assistant",
  doing: null,
  isBusy: false,
  asked: null,
  tabs: 0,
  picker: null,
};

/** Only for the user, so what they typed isn't hidden in the address. */
export function describeState(
  key: string,
  session: BrowserSession,
  title: string,
): LiveState {
  const { page, context, doing, waiting, asked, picker } = session;
  const url = page.url();
  const isTheirs = hasUserControl(session) && !session.finishing;
  return {
    type: "state",
    state: "live",
    session: getScope(key),
    url: url === "about:blank" ? "" : url,
    title,
    control: isTheirs ? "user" : "assistant",
    doing,
    isBusy: waiting > 0,
    asked,
    tabs: context.pages().length,
    picker: isTheirs ? (picker?.shown ?? null) : null,
  };
}
