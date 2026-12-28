import { INSTANCE_HEADER } from "~/server/api/instance-header";
import {
  CHAT_CLOSED_STATUS,
  chatAccepted,
  type ChatRequest,
} from "~/server/api/routers/conversation/send-message.schema";
import type { ThreadMessage } from "~/server/api/routers/conversation/thread-message";
import type { WireEvent } from "~/server/api/routers/conversation/wire";
import { getLostReason, type LostReason } from "./lost-session";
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
  | { type: "refused"; reason: string | null }
  /** The day's limit is reached. */
  | { type: "closed" }
  | { type: "lost"; reason: LostReason }
  | { type: "unreachable" };

/** The message itself says that it wasn't sent. These say why. */
const REFUSALS: Record<number, string> = {
  400: "Something in that message is gone, such as a file or what it replies to.",
  413: "That message is too long.",
};

/** How long to wait for an answer to begin. Long texts on slow mobile data need more. */
const LIMIT_MS = 15_000;
const UPLOAD_CHARS_PER_MS = 20;

/** The one route that streams, which tRPC isn't used for. */
export class ChatApi {
  constructor(private readonly instanceId: string) {}

  send(entry: OutboxEntry): Promise<ChatAnswer> {
    const { id, text, quote, action } = entry;
    const files = entry.files.map(({ fileId }) => fileId);
    return this.post({ message: { id, text, files, quote, action } });
  }

  /** Asks for waiting messages to be answered. */
  kick(): Promise<ChatAnswer> {
    return this.post({ kick: true });
  }

  resume(runId: string): Promise<ChatAnswer> {
    return this.request(`/api/chat?runId=${encodeURIComponent(runId)}`);
  }

  private post(body: ChatRequest): Promise<ChatAnswer> {
    return this.request("/api/chat", JSON.stringify(body));
  }

  private async request(url: string, json?: string): Promise<ChatAnswer> {
    const controller = new AbortController();
    const limit = setTimeout(
      () => controller.abort(),
      LIMIT_MS + (json?.length ?? 0) / UPLOAD_CHARS_PER_MS,
    );
    try {
      const response = await fetch(url, {
        ...(json !== undefined && { method: "POST", body: json }),
        headers: {
          [INSTANCE_HEADER]: this.instanceId,
          ...(json !== undefined && { "Content-Type": "application/json" }),
        },
        signal: controller.signal,
      });
      const { status, body, headers } = response;
      if (status >= 500 || status === 408 || status === 429) {
        return { type: "unreachable" };
      }
      if (status === CHAT_CLOSED_STATUS) return { type: "closed" };
      const lost = getLostReason(status);
      if (lost) return { type: "lost", reason: lost };
      if (!response.ok) {
        const text = status === 409 ? await response.text() : "";
        return {
          type: "refused",
          reason: text || (REFUSALS[status] ?? null),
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
    } finally {
      // A stream goes on for as long as it takes.
      clearTimeout(limit);
    }
  }
}
