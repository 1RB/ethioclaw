const KNOWN_APPS =
  /FBAN|FBAV|FB_IAB|Instagram|Threads|Barcelona|Line\/|Snapchat|TikTok|musical_ly|Bytedance|LinkedInApp|Pinterest\/|Twitter|MicroMessenger|GSA\//i;

/**
 * The browser to name when this page is shown inside another app, where Google
 * refuses to sign anyone in. Null in a browser and in the installed app.
 */
export function getBrowserToOpen(): "Safari" | "Chrome" | null {
  const { userAgent } = navigator;
  const isAndroid = userAgent.includes("Android");
  const isApple = /iPhone|iPad|iPod/.test(userAgent);
  if (!isAndroid && !isApple) return null;
  if (window.matchMedia("(display-mode: standalone)").matches) return null;
  const isWebView = isAndroid
    ? userAgent.includes("; wv)")
    : !userAgent.includes("Safari/");
  if (!isWebView && !KNOWN_APPS.test(userAgent)) return null;
  return isAndroid ? "Chrome" : "Safari";
}
