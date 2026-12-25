"use client";

import { useEffect } from "react";
import { useConversation } from "../store/use-conversation";

const COUNT = /^\(\d+\) /;

/** The number of open requests, in the tab and on the app's icon. */
export function useTitleCount(): void {
  const count = useConversation(({ pending }) => pending.length);

  useEffect(() => {
    if (count === 0) {
      void navigator.clearAppBadge?.().catch(() => undefined);
      return;
    }
    void navigator.setAppBadge?.(count).catch(() => undefined);

    const show = () => {
      const title = document.title.replace(COUNT, "");
      const shown = `(${count}) ${title}`;
      if (document.title !== shown) document.title = shown;
    };
    show();
    // Every screen sets a title of its own.
    const observer = new MutationObserver(show);
    observer.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => {
      observer.disconnect();
      document.title = document.title.replace(COUNT, "");
    };
  }, [count]);
}
