import type { Page, Request, Response } from "playwright-core";
import { hideSecrets } from "./hide-secrets";

const POLL_MS = 150;

export interface RequestWatch {
  /** Whether a request carried something private to a server. */
  hasSent: () => boolean;
  /** Whether a server refused a request with something private in it. */
  wasRefused: () => boolean;
  /** Waits until nothing has been asked of a server for `quietMs`. */
  settle: (options: {
    quietMs: number;
    limitMs: number;
    isDone: () => boolean;
  }) => Promise<boolean>;
  stop: () => void;
}

/** Playwright's own "networkidle" only looks at how a page first loaded. */
export function watchRequests(page: Page, secrets: string[]): RequestWatch {
  const open = new Set<Request>();
  const carriers = new Set<Request>();
  let changedAt = Date.now();
  let isRefused = false;

  const onStart = (request: Request) => {
    if (!["xhr", "fetch", "document"].includes(request.resourceType())) return;
    open.add(request);
    changedAt = Date.now();
    const body = request.postData() ?? "";
    if (body && hideSecrets(secrets, body) !== body) carriers.add(request);
  };
  const onEnd = (request: Request) => {
    if (open.delete(request)) changedAt = Date.now();
  };
  const onResponse = (response: Response) => {
    if (
      carriers.has(response.request()) &&
      [400, 401, 403, 422].includes(response.status())
    ) {
      isRefused = true;
    }
  };
  page.on("request", onStart);
  page.on("requestfinished", onEnd);
  page.on("requestfailed", onEnd);
  page.on("response", onResponse);

  return {
    hasSent: () => carriers.size > 0,
    wasRefused: () => isRefused,
    settle: async ({ quietMs, limitMs, isDone }) => {
      const end = Date.now() + limitMs;
      while (Date.now() < end) {
        if (isDone()) return true;
        if (open.size === 0 && Date.now() - changedAt >= quietMs) return true;
        await new Promise((resolve) => setTimeout(resolve, POLL_MS));
      }
      return false;
    },
    stop: () => {
      page.off("request", onStart);
      page.off("requestfinished", onEnd);
      page.off("requestfailed", onEnd);
      page.off("response", onResponse);
    },
  };
}
