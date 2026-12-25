import type { LanguageModelMiddleware } from "ai";
import type { ModelPrice } from "./model-prices";

type WrapGenerate = NonNullable<LanguageModelMiddleware["wrapGenerate"]>;
type CallParams = Parameters<WrapGenerate>[0]["params"];
export type CallUsage = Awaited<ReturnType<WrapGenerate>>["usage"];

/** As in `token-estimation.ts`, but of bytes: most scripts need more tokens. */
const BYTES_PER_TOKEN = 4;
/** A photo's tokens depend on its size and not on its bytes. */
const TOKENS_PER_FILE = 2_000;

export function estimateTokens(text: string): number {
  return Math.ceil(Buffer.byteLength(text) / BYTES_PER_TOKEN);
}

function estimatePromptTokens({ prompt, tools }: CallParams): number {
  let tokens = estimateTokens(JSON.stringify(tools ?? []));
  for (const { content } of prompt) {
    if (typeof content === "string") {
      tokens += estimateTokens(content);
      continue;
    }
    for (const part of content) {
      tokens +=
        part.type === "file"
          ? TOKENS_PER_FILE
          : estimateTokens(JSON.stringify(part));
    }
  }
  return tokens;
}

interface CallToPrice {
  price: ModelPrice;
  params: CallParams;
  /** What the provider reported. Missing if the call broke off before that. */
  usage?: CallUsage;
  /** What is known to have been written, for when it wasn't reported. */
  estimatedOutputTokens: number;
}

/** What a call cost in millionths of a dollar, estimated where nothing says so. */
export function getCallCost({
  price,
  params,
  usage,
  estimatedOutputTokens,
}: CallToPrice): number {
  const input = usage?.inputTokens.total;
  const output = usage?.outputTokens.total;
  if (!input) {
    return Math.ceil(
      estimatePromptTokens(params) * price.input +
        Math.max(output ?? 0, estimatedOutputTokens) * price.output,
    );
  }
  const cached = Math.min(usage?.inputTokens.cacheRead ?? 0, input);
  return Math.ceil(
    (input - cached) * price.input +
      cached * price.cachedInput +
      (output ?? estimatedOutputTokens) * price.output,
  );
}
