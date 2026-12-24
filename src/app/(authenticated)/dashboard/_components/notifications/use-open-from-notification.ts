"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

const openMessage = z.object({
  type: z.literal("open-message"),
  messageId: z.string().nullable(),
});

/**
 * Opens what a tapped notification is about without reloading the page. Mount it
 * once, where the thread lives. Without it the service worker reloads instead.
 */
export function useOpenFromNotification() {
  const router = useRouter();

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const handleMessage = (event: MessageEvent<unknown>) => {
      const message = openMessage.safeParse(event.data);
      if (!message.success) return;
      event.ports[0]?.postMessage("ok");
      const { messageId } = message.data;
      router.push(
        messageId
          ? `/dashboard?m=${encodeURIComponent(messageId)}`
          : "/dashboard",
      );
    };
    navigator.serviceWorker.addEventListener("message", handleMessage);
    return () =>
      navigator.serviceWorker.removeEventListener("message", handleMessage);
  }, [router]);
}
