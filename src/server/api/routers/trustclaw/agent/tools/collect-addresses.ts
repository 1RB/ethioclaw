import type { ToolSet } from "ai";
import { findAddresses } from "./find-addresses";

const MAX_ADDRESSES = 5_000;

/**
 * Adds the addresses that apps return, such as search results, to `found`. One
 * the model passed in itself doesn't count when it comes back as an echo.
 */
export function collectAddresses(tools: ToolSet, found: Set<string>): ToolSet {
  const collecting: ToolSet = {};
  for (const [name, tool] of Object.entries(tools)) {
    const { execute } = tool;
    collecting[name] = !execute
      ? tool
      : {
          ...tool,
          execute: async (...args: Parameters<typeof execute>) => {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- passthrough of the provider's untyped result
            const output = await execute(...args);
            const asked = JSON.stringify(args[0] ?? "");
            for (const address of findAddresses(JSON.stringify(output) ?? "")) {
              const { host, pathname, search } = new URL(address);
              const isEcho =
                asked.includes(host) ||
                (search.length > 1 && asked.includes(search.slice(1))) ||
                (pathname.length > 1 && asked.includes(pathname));
              if (!isEcho && found.size < MAX_ADDRESSES) found.add(address);
            }
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- passthrough of the provider's untyped result
            return output;
          },
        };
  }
  return collecting;
}
