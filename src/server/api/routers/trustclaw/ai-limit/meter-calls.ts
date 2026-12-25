import { APICallError, type LanguageModelMiddleware } from "ai";
import moment from "moment";
import type { AiBudget } from "./ai-budget";
import { estimateTokens, getCallCost, type CallUsage } from "./call-cost";
import { getModelPrice } from "./model-prices";

type WrapStream = NonNullable<LanguageModelMiddleware["wrapStream"]>;
type StreamPart =
  Awaited<ReturnType<WrapStream>>["stream"] extends ReadableStream<infer Part>
    ? Part
    : never;

/** For an answer that never came: how much was written by then isn't known. */
const ASSUMED_TOKENS_PER_SECOND = 100;

/**
 * The provider answered with an error or wasn't reached, so it bills nothing. An
 * outage must not use up anyone's day.
 */
function wasRefused(error: Error | null): boolean {
  return (
    APICallError.isInstance(error) &&
    (error.statusCode === undefined || error.statusCode >= 400)
  );
}

function toError(error: unknown): Error | null {
  return error instanceof Error ? error : null;
}

function getWrittenText(part: StreamPart): string {
  return part.type === "text-delta" ||
    part.type === "reasoning-delta" ||
    part.type === "tool-input-delta"
    ? part.delta
    : "";
}

/**
 * Counts every call to the model against the budget and starts none once that is
 * used up. A call that is cut off counts by what is known of it.
 */
export function meterCalls(
  modelId: string,
  budget: AiBudget,
): LanguageModelMiddleware {
  const price = getModelPrice(modelId);
  return {
    specificationVersion: "v3",

    wrapGenerate: async ({ doGenerate, params }) => {
      await budget.startCall(params.abortSignal);
      const startedAt = moment();
      try {
        const result = await doGenerate();
        await budget.endCall(
          getCallCost({
            price,
            params,
            usage: result.usage,
            estimatedOutputTokens: estimateTokens(
              JSON.stringify(result.content),
            ),
          }),
        );
        return result;
      } catch (error) {
        const estimatedOutputTokens = Math.min(
          Math.ceil(
            moment().diff(startedAt, "seconds", true) *
              ASSUMED_TOKENS_PER_SECOND,
          ),
          params.maxOutputTokens ?? Infinity,
        );
        await budget.endCall(
          wasRefused(toError(error))
            ? 0
            : getCallCost({ price, params, estimatedOutputTokens }),
        );
        throw error;
      }
    },

    wrapStream: async ({ doStream, params }) => {
      const { abortSignal } = params;
      await budget.startCall(abortSignal);
      let writtenTokens = 0;
      let isCounted = false;
      const count = async (usage?: CallUsage, isFree = false) => {
        if (isCounted) return;
        isCounted = true;
        abortSignal?.removeEventListener("abort", countCutOff);
        await budget.endCall(
          isFree
            ? 0
            : getCallCost({
                price,
                params,
                usage,
                estimatedOutputTokens: Math.ceil(writtenTokens),
              }),
        );
      };
      // After a stop nobody may read on, so the stream itself can't tell.
      const countCutOff = () => void count();
      abortSignal?.addEventListener("abort", countCutOff, { once: true });

      try {
        const result = await doStream();
        const reader = result.stream.getReader();
        return {
          ...result,
          stream: new ReadableStream<StreamPart>({
            pull: async (controller) => {
              try {
                const { done, value } = await reader.read();
                if (done) {
                  await count();
                  controller.close();
                  return;
                }
                writtenTokens += Buffer.byteLength(getWrittenText(value)) / 4;
                // Before it is passed on, so that the next step knows of it.
                if (value.type === "finish") await count(value.usage);
                controller.enqueue(value);
              } catch (error) {
                await count();
                controller.error(error);
              }
            },
            cancel: async (reason) => {
              await count();
              await reader.cancel(reason);
            },
          }),
        };
      } catch (error) {
        await count(undefined, wasRefused(toError(error)));
        throw error;
      }
    },
  };
}
