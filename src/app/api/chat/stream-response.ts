import { UI_MESSAGE_STREAM_HEADERS } from "ai";

const PING_MS = 15_000;
/** A comment, which readers of the stream skip. */
const PING = ": ping\n\n";

/** Sends the events of a run, with a sign of life so proxies keep it open. */
export function streamResponse(
  stream: ReadableStream<string>,
  runId: string,
): Response {
  let timer: ReturnType<typeof setInterval> | undefined;
  const withPings = stream.pipeThrough(
    new TransformStream<string, string>({
      start: (controller) => {
        // The headers only go out with the first piece of the body.
        controller.enqueue(PING);
        timer = setInterval(() => {
          try {
            controller.enqueue(PING);
          } catch {
            // The reader is gone.
            clearInterval(timer);
          }
        }, PING_MS);
        timer.unref();
      },
      flush: () => clearInterval(timer),
    }),
  );
  return new Response(withPings.pipeThrough(new TextEncoderStream()), {
    headers: { ...UI_MESSAGE_STREAM_HEADERS, "X-Run-Id": runId },
  });
}
