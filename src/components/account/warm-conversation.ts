import { z } from "zod";

const scriptPaths = z.array(z.string().startsWith("/_next/"));
let isStarted = false;

/**
 * Fetches the scripts of the conversation while someone fills in the panel. On a
 * slow phone that is most of the wait between signing up and being in it.
 */
export async function warmConversation(): Promise<void> {
  if (isStarted) return;
  isStarted = true;
  try {
    const response = await fetch("/login/app-chunks");
    const scripts = scriptPaths.parse(await response.json());
    for (const href of scripts) {
      const link = document.createElement("link");
      link.rel = "prefetch";
      link.as = "script";
      link.href = href;
      document.head.append(link);
    }
  } catch {
    // They load when they are needed
  }
}
