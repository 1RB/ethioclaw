import {
  clearStreamingMessage,
  setStreamingMessage,
  subscribeToStop,
} from "~/server/clients/redis";

/**
 * Makes a run known to the user's other visits, which can then follow and stop
 * it. A reply still works when Redis is missing or down, just without that.
 */
export function trackStreamingRun(instanceId: string, streamId: string) {
  const stopController = new AbortController();
  let cleanUp: Array<() => Promise<void>> = [];

  const end = async () => {
    const tasks = cleanUp;
    cleanUp = [];
    try {
      await Promise.all(tasks.map((task) => task()));
    } catch (error) {
      console.error("[chat] releasing the stream failed:", error);
    }
  };

  const start = async (messageId: string) => {
    const run = { streamId, messageId };
    try {
      await setStreamingMessage(instanceId, run);
      cleanUp.push(() => clearStreamingMessage(instanceId, run));
      cleanUp.push(
        await subscribeToStop(streamId, () => stopController.abort()),
      );
    } catch (error) {
      console.error("[chat] tracking the stream failed:", error);
    }
  };

  return { start, end, stopSignal: stopController.signal };
}
