import { stepCountIs, streamText } from "ai";
import type {
  LanguageModel,
  StopCondition,
  SystemModelMessage,
  ToolSet,
  UIMessageChunk,
} from "ai";
import type { RunRecorder } from "./run-recorder";
import type { ReconstructedMessage } from "./types";

export const MAX_STEPS = 100;
/**
 * How long after its time limit a run may still work on its last step. Then it is
 * cut off, as the host would soon do so before anything is saved or counted.
 */
export const OVERTIME_SECONDS = 30;

interface RunAgentParams {
  model: LanguageModel;
  system: SystemModelMessage;
  messages: ReconstructedMessage[];
  tools: ToolSet;
  recorder: RunRecorder;
  replyId: string;
  signal: AbortSignal;
  /** Asked after each step whose calls have finished. */
  shouldEnd: StopCondition<ToolSet>;
  onChunk: (chunk: UIMessageChunk) => void;
}

/**
 * Runs the model until it is done, told to end or cut off, and never throws: the
 * recorder knows how it went. It reads the stream itself, so the run doesn't
 * depend on anyone watching.
 */
export async function runAgent({
  model,
  system,
  messages,
  tools,
  recorder,
  replyId,
  signal,
  shouldEnd,
  onChunk,
}: RunAgentParams): Promise<void> {
  const isAborted = new Promise<void>((resolve) => {
    if (signal.aborted) resolve();
    signal.addEventListener("abort", () => resolve(), { once: true });
  });

  const consume = async () => {
    try {
      const result = streamText({
        model,
        system,
        messages,
        tools,
        stopWhen: [stepCountIs(MAX_STEPS), shouldEnd],
        abortSignal: signal,
        experimental_transform: recorder.observe(),
        onStepFinish: (step) => recorder.finishStep(step),
        onError: ({ error }) => {
          if (!signal.aborted)
            console.error("[agent] the model failed:", error);
        },
      });
      const chunks = result.toUIMessageStream({
        // Gives the reply its row's id in the browser too. The SDK only sends an
        // id when it is told about earlier messages.
        originalMessages: [],
        generateMessageId: () => replyId,
      });
      for await (const chunk of chunks) {
        if (!signal.aborted) onChunk(chunk);
      }
    } catch (error) {
      if (!signal.aborted) console.error("[agent] the run failed:", error);
    }
  };
  // The stream ends only when its calls do, which can't always be interrupted.
  await Promise.race([consume(), isAborted]);
}
