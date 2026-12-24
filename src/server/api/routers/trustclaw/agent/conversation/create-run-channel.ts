import { encodeWireEvent, type WireEvent } from "../../../conversation/wire";
import { getStreamContext } from "./stream-store";

export interface RunChannel {
  emit: (event: WireEvent) => void;
  /** Everything emitted so far and from now on, as it goes over the wire. */
  read: () => ReadableStream<string>;
  close: () => void;
}

/**
 * Carries what a run emits to whoever reads it. Nobody has to: a reader that
 * goes away or is slow never holds the run up.
 */
export function createRunChannel(runId: string): RunChannel {
  const readers = new Set<ReadableStreamDefaultController<string>>();
  const sent: string[] = [];
  let isClosed = false;

  const read = () => {
    let own: ReadableStreamDefaultController<string> | undefined;
    return new ReadableStream<string>({
      start: (controller) => {
        own = controller;
        for (const line of sent) controller.enqueue(line);
        if (isClosed) controller.close();
        else readers.add(controller);
      },
      cancel: () => {
        if (own) readers.delete(own);
      },
    });
  };

  getStreamContext()
    ?.createNewResumableStream(runId, read)
    .catch((error) =>
      console.error("[chat] publishing the stream failed:", error),
    );

  return {
    read,
    emit: (event) => {
      if (isClosed) return;
      const line = encodeWireEvent(event);
      sent.push(line);
      for (const reader of readers) reader.enqueue(line);
    },
    close: () => {
      if (isClosed) return;
      isClosed = true;
      for (const reader of readers) reader.close();
      readers.clear();
    },
  };
}
