import { LiveView } from "./live-view";

const views = new Map<string, LiveView>();

/** The live view of a reply's browser, the same for its card and the large one. */
export function getLiveView(messageId: string): LiveView {
  let view = views.get(messageId);
  if (!view) {
    view = new LiveView();
    views.set(messageId, view);
  }
  return view;
}
