"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useConversationActions } from "../store/use-conversation-actions";

/** Opens the message that `?m=` names, as links from Telegram and notifications do. */
export function useDeepLink(): void {
  const router = useRouter();
  const pathname = usePathname();
  const messageId = useSearchParams().get("m");
  const { jumpTo } = useConversationActions();

  useEffect(() => {
    if (!messageId) return;
    void jumpTo({ messageId, bubbleKey: "" });
    router.replace(pathname, { scroll: false });
  }, [messageId, jumpTo, pathname, router]);
}
