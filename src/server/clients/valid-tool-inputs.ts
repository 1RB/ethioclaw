import type { LanguageModelMiddleware } from "ai";

const isObject = (input: unknown) =>
  typeof input === "object" && input !== null && !Array.isArray(input);

/**
 * A call whose input was cut off or isn't valid JSON is told so in its result.
 * The API refuses the broken input itself, and with it the whole next step.
 */
export const validToolInputs: LanguageModelMiddleware = {
  specificationVersion: "v3",
  transformParams: async ({ params }) => ({
    ...params,
    prompt: params.prompt.map((message) =>
      message.role === "assistant"
        ? {
            ...message,
            content: message.content.map((part) =>
              part.type === "tool-call" && !isObject(part.input)
                ? { ...part, input: {} }
                : part,
            ),
          }
        : message,
    ),
  }),
};
