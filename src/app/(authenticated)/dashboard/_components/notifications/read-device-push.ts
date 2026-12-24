export type DevicePush =
  | "on"
  | "off"
  /** Refused before. Only the browser's own settings can change that. */
  | "blocked"
  /** iPhone and iPad only allow it from the Home Screen. */
  | "needs_install"
  | "unsupported";

function isIosTab(): boolean {
  const isIos =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    // iPads say they are a Mac
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return isIos && !window.matchMedia("(display-mode: standalone)").matches;
}

/** The subscription of this browser, if it was made with the server's current key. */
export async function getDeviceSubscription(
  publicKey: string,
): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration("/");
  const subscription = await registration?.pushManager.getSubscription();
  const key = subscription?.options.applicationServerKey;
  if (!subscription || !key) return null;
  const encoded = btoa(String.fromCharCode(...new Uint8Array(key)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
  return encoded === publicKey ? subscription : null;
}

export async function readDevicePush(publicKey: string): Promise<DevicePush> {
  const isSupported =
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;
  if (!isSupported) return isIosTab() ? "needs_install" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  if (Notification.permission === "default") return "off";
  return (await getDeviceSubscription(publicKey)) ? "on" : "off";
}
