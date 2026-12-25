import { APICallError, type LanguageModelMiddleware } from "ai";
import moment, { type Moment } from "moment";
import type { AllowedModel } from "../allowed-models.schema";
import type { AiBudget } from "./ai-budget";
import { estimateTokens, getCallCost, type CallUsage } from "./call-cost";
import { getStartedUsage } from "./get-started-usage";
import { isServicePaused } from "./is-service-paused";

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

function estimateOutputByTime(
  startedAt: Moment,
  { maxOutputTokens = Infinity }: { maxOutputTokens?: number },
): number {
  const seconds = moment().diff(startedAt, "seconds", true);
  return Math.min(
    Math.ceil(seconds * ASSUMED_TOKENS_PER_SECOND),
    maxOutputTokens,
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
  modelId: AllowedModel,
  budget: AiBudget,
): LanguageModelMiddleware {
  return {
    specificationVersion: "v3",

    wrapGenerate: async ({ doGenerate, params }) => {
      await budget.startCall(params.abortSignal);
      const startedAt = moment();
      try {
        const result = await doGenerate();
        await budget.endCall(
          getCallCost({
            modelId,
            params,
            usage: result.usage,
            estimatedOutputTokens: estimateTokens(
              JSON.stringify(result.content),
            ),
          }),
        );
        return result;
      } catch (error) {
        if (isServicePaused(error)) budget.pause();
        const estimatedOutputTokens = estimateOutputByTime(startedAt, params);
        await budget.endCall(
          wasRefused(toError(error))
            ? 0
            : getCallCost({ modelId, params, estimatedOutputTokens }),
        );
        throw error;
      }
    },

    wrapStream: async ({ model, params }) => {
      const { abortSignal } = params;
      await budget.startCall(abortSignal);
      const startedAt = moment();
      let writtenTokens = 0;
      let startedUsage: CallUsage | undefined;
      let isCounted = false;
      const count = async (usage?: CallUsage, isFree = false) => {
        if (isCounted) return;
        isCounted = true;
        abortSignal?.removeEventListener("abort", countCutOff);
        await budget.endCall(
          isFree
            ? 0
            : getCallCost({
                modelId,
                params,
                usage: usage ?? startedUsage,
                // What the model thinks isn't in the stream, but it is billed.
                estimatedOutputTokens: Math.max(
                  Math.ceil(writtenTokens),
                  startedUsage ? estimateOutputByTime(startedAt, params) : 0,
                ),
              }),
        );
      };
      // After a stop nobody may read on, so the stream itself can't tell.
      const countCutOff = () => void count();
      abortSignal?.addEventListener("abort", countCutOff, { once: true });

      try {
        const result = await model.doStream({
          ...params,
          includeRawChunks: true,
        });
        const reader = result.stream.getReader();
        return {
          ...result,
          stream: new ReadableStream<StreamPart>({
            pull: async (controller) => {
              try {
                let { done, value } = await reader.read();
                while (value?.type === "raw") {
                  startedUsage ??= getStartedUsage(value.rawValue) ?? undefined;
                  ({ done, value } = await reader.read());
                }
                if (done || !value) {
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
        if (isServicePaused(error)) budget.pause();
        await count(undefined, wasRefused(toError(error)));
        throw error;
      }
    },
  };
}
