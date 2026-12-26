import type { ToolSet } from "ai";
import type { AddressBook } from "./address-book";

/** Notes the addresses that apps return, such as search results. */
export function collectAddresses(tools: ToolSet, book: AddressBook): ToolSet {
  const collecting: ToolSet = {};
  for (const [name, tool] of Object.entries(tools)) {
    const { execute } = tool;
    collecting[name] = !execute
      ? tool
      : {
          ...tool,
          execute: async (...args: Parameters<typeof execute>) => {
            book.noteAsked(args[0]);
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- passthrough of the provider's untyped result
            const output = await execute(...args);
            book.noteReturned(output);
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- passthrough of the provider's untyped result
            return output;
          },
        };
  }
  return collecting;
}
