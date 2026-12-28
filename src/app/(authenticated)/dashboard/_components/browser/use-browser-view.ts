import { create } from "zustand";

interface BrowserView {
  /** The reply whose browser is open large. */
  messageId: string | null;
  /** They asked for it on the card, so it is theirs as soon as it is there. */
  takesOver: boolean;
}

/** Shows a reply's browser over the thread. One at a time. */
export const useBrowserView = create<BrowserView>(() => ({
  messageId: null,
  takesOver: false,
}));

export function openBrowserView(
  messageId: string,
  { takesOver = false } = {},
): void {
  useBrowserView.setState({ messageId, takesOver });
}

export function closeBrowserView(): void {
  useBrowserView.setState({ messageId: null, takesOver: false });
}
