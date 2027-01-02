import { NextResponse } from "next/server";
import { authorizeCron } from "~/app/api/cron/trustclaw/authorize";
import { env } from "~/env";
import { inlineFiles } from "~/server/files/inline-files";
import {
  CLAUDE_MESSAGES_URL,
  KEY_OWNER_HEADER,
} from "~/server/own-key/claude-url";
import { fetchWithOwnKey } from "~/server/own-key/fetch-with-own-key";
import { workerClaudeInput } from "./route.schema";

const REQUEST_HEADERS = ["anthropic-version", "anthropic-beta"];
const ANSWER_HEADERS = [
  "content-type",
  "request-id",
  "retry-after",
  "retry-after-ms",
];

function pickHeaders(from: Headers, names: string[]): Headers {
  const picked = new Headers();
  for (const name of names) {
    const value = from.get(name);
    if (value) picked.set(name, value);
  }
  return picked;
}

/**
 * Passes a model call of the worker on to Claude, so that the key is only here,
 * also one that a user brought.
 * The worker counts it against the day's limit, as it does every call.
 */
export async function POST(request: Request) {
  const refusal = authorizeCron(request);
  if (refusal) return refusal;
  if (env.IS_WORKER === "true") {
    return NextResponse.json({ error: "No key here" }, { status: 404 });
  }
  const keyOwner = request.headers.get(KEY_OWNER_HEADER);
  if (!keyOwner && !env.ANTHROPIC_API_KEY) {
    // What Claude answers without a key, and what the worker takes as paused
    return NextResponse.json({ error: "No key" }, { status: 401 });
  }

  const body = await request.text();
  let isAllowed = false;
  try {
    isAllowed = workerClaudeInput.safeParse(JSON.parse(body)).success;
  } catch {
    // Not JSON
  }
  if (!isAllowed) {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  const headers = pickHeaders(request.headers, REQUEST_HEADERS);
  headers.set("content-type", "application/json");
  try {
    const init = {
      method: "POST",
      headers,
      body: await inlineFiles(body),
      // A reply that is stopped shouldn't be written, and paid for, to its end
      signal: request.signal,
      cache: "no-store",
    } satisfies RequestInit;
    if (!keyOwner) headers.set("x-api-key", env.ANTHROPIC_API_KEY ?? "");
    const answer = keyOwner
      ? await fetchWithOwnKey(keyOwner, CLAUDE_MESSAGES_URL, init)
      : await fetch(CLAUDE_MESSAGES_URL, init);
    const answerHeaders = pickHeaders(answer.headers, ANSWER_HEADERS);
    answerHeaders.set("cache-control", "no-cache, no-transform");
    return new Response(answer.body, {
      status: answer.status,
      headers: answerHeaders,
    });
  } catch (error) {
    if (!request.signal.aborted) console.error("[claude] unreachable:", error);
    return NextResponse.json({ error: "Claude unreachable" }, { status: 502 });
  }
}

export const maxDuration = 300;
