import { createTRPCClient, httpLink } from "@trpc/client";
import SuperJSON from "superjson";
import { getBaseUrl } from "~/clients/trpc/shared";
import type { AppRouter } from "~/server/api/root";

/**
 * For changes that are sent as the page closes. `keepalive` lets the browser
 * finish the request, and without batching it leaves at once.
 */
export const lastingClient = createTRPCClient<AppRouter>({
  links: [
    httpLink({
      transformer: SuperJSON,
      url: `${getBaseUrl()}/api/trpc`,
      headers: { "x-trpc-source": "nextjs-react" },
      fetch: (url, options) => fetch(url, { ...options, keepalive: true }),
    }),
  ],
});
