import {
  chatAccepted,
  type ChatRequest,
} from "~/server/api/routers/conversation/send-message.schema";
import type { ThreadMessage } from "~/server/api/routers/conversation/thread-message";
import type { WireEvent } from "~/server/api/routers/conversation/wire";
import type { OutboxEntry } from "./outbox-entry";
import { readWire } from "./read-wire";

export type ChatAnswer =
  /** This browser carries the run and hears everything it does. */
  | {
      type: "stream";
      events: AsyncIterable<WireEvent>;
      controller: AbortController;
    }
  | { type: "queued"; message: ThreadMessage | null }
  | { type: "already_started" }
  | { type: "refused"; reason: string }
  | { type: "unreachable" };

const REFUSALS: Record<number, string> = {
  400: "That message couldn't be sent.",
  401: "Please log in again.",
  413: "That message is too long.",
};

/** The one route that streams, which tRPC isn't used for. */
export class ChatApi {
  send({ id, text, images, quote, action }: OutboxEntry): Promise<ChatAnswer> {
    return this.post({ message: { id, text, images, quote, action } });
  }

  /** Asks for waiting messages to be answered. */
  kick(): Promise<ChatAnswer> {
    return this.post({ kick: true });
  }

  resume(runId: string): Promise<ChatAnswer> {
    return this.request(`/api/chat?runId=${encodeURIComponent(runId)}`, {});
  }

  private post(body: ChatRequest): Promise<ChatAnswer> {
    return this.request("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  private async request(url: string, init: RequestInit): Promise<ChatAnswer> {
    const controller = new AbortController();
    try {
      const response = await fetch(url, { ...init, signal: controller.signal });
      const { status, body, headers } = response;
      if (status >= 500 || status === 408 || status === 429) {
        return { type: "unreachable" };
      }
      if (!response.ok) {
        const text = status === 409 ? await response.text() : "";
        return {
          type: "refused",
          reason:
            text || (REFUSALS[status] ?? "That message couldn't be sent."),
        };
      }
      if (
        headers.get("Content-Type")?.startsWith("text/event-stream") &&
        body
      ) {
        return { type: "stream", events: readWire(body), controller };
      }
      if (status === 204) return { type: "queued", message: null };
      const accepted = chatAccepted.parse(await response.json());
      return accepted.status === "queued"
        ? { type: "queued", message: accepted.message }
        : { type: "already_started" };
    } catch {
      return { type: "unreachable" };
    }
  }
}
