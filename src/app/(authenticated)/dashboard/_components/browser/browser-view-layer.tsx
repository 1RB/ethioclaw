"use client";

import dynamic from "next/dynamic";
import { closeBrowserView, useBrowserView } from "./use-browser-view";

const BrowserView = dynamic(
  () => import("./browser-view").then((module) => module.BrowserView),
  { ssr: false },
);

/** Shows the browser that `openBrowserView` asked for. One per page. */
export function BrowserViewLayer() {
  const { messageId, takesOver } = useBrowserView();
  return messageId ? (
    <BrowserView
      key={messageId}
      messageId={messageId}
      takesOver={takesOver}
      onClose={closeBrowserView}
    />
  ) : null;
}
