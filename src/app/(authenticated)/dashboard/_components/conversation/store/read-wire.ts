import {
  decodeWireLine,
  type WireEvent,
} from "~/server/api/routers/conversation/wire";

/** The events of one answer of /api/chat, as they arrive. */
export async function* readWire(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<WireEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      const lines = (rest + decoder.decode(value, { stream: true })).split(
        "\n",
      );
      rest = lines.pop() ?? "";
      for (const line of lines) {
        const event = decodeWireLine(line);
        if (event) yield event;
      }
    }
  } finally {
    void reader.cancel().catch(() => undefined);
  }
}
