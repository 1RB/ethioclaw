// @ts-nocheck: a worker's globals clash with the browser types the app is checked with

// Shows notifications and opens what they are about. It has no fetch handler on
// purpose: pages and data always come from the network, never from a cache here.

const TITLE = "Your assistant has an update";
const APP = "/dashboard";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Pushes carry nothing, so ask what the newest notice is about.
async function getMessageId() {
  try {
    const response = await fetch("/api/trpc/conversation.pushTarget", {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const { result } = await response.json();
    const { messageId } = result.data.json;
    return typeof messageId === "string" ? messageId : null;
  } catch {
    return null;
  }
}

// Browsers take the permission away if a push shows nothing, so this always shows.
self.addEventListener("push", (event) => {
  event.waitUntil(
    getMessageId().then((messageId) =>
      self.registration.showNotification(TITLE, {
        icon: "/icon-192.png",
        tag: messageId ?? "update",
        renotify: true,
        data: { messageId },
      }),
    ),
  );
});

// An open app moves there by itself and answers, so that nothing it holds is lost.
function askToOpen(client, messageId) {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => resolve(true);
    setTimeout(() => resolve(false), 1000);
    client.postMessage({ type: "open-message", messageId }, [port2]);
  });
}

async function open(messageId) {
  const url = messageId ? `${APP}?m=${encodeURIComponent(messageId)}` : APP;
  const windows = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });
  const inApp = windows.filter(
    (client) => new URL(client.url).pathname.split("/")[1] === APP.slice(1),
  );
  const client = inApp.find((c) => c.visibilityState === "visible") ?? inApp[0];
  if (!client) return self.clients.openWindow(url);
  try {
    // First, while the tap still counts
    const focused = await client.focus();
    if (!(await askToOpen(focused, messageId))) await focused.navigate(url);
  } catch {
    await self.clients.openWindow(url);
  }
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(open(event.notification.data?.messageId ?? null));
});

// The browser replaced its subscription. The old one stops working by itself.
self.addEventListener("pushsubscriptionchange", (event) => {
  const options = event.oldSubscription?.options;
  event.waitUntil(
    (async () => {
      const subscription =
        event.newSubscription ??
        (options && (await self.registration.pushManager.subscribe(options)));
      if (!subscription) return;
      const { endpoint, keys } = subscription.toJSON();
      await fetch("/api/trpc/conversation.subscribePush", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ json: { endpoint, keys } }),
      });
    })(),
  );
});
