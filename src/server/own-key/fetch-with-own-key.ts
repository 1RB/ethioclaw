import { getRefusal } from "~/server/api/routers/trustclaw/ai-limit/get-refusal";
import { KEY_REMOVED_STATUS } from "./claude-url";
import { loadKey, setKeyProblem, type StoredKey } from "./stored-key";

async function noteProblem(stored: StoredKey, answer: Response): Promise<void> {
  try {
    const problem = getRefusal(answer.status, await answer.text());
    if (problem) await setKeyProblem(stored, problem);
  } catch (error) {
    console.error("[own-key] noting a refusal failed:", error);
  }
}

/**
 * Asks Claude with the user's own key, and keeps in mind if it is refused. Only the
 * app itself does this, never the worker.
 */
export async function fetchWithOwnKey(
  userId: string,
  url: RequestInfo | URL,
  init: RequestInit,
): Promise<Response> {
  const stored = await loadKey(userId);
  if (!stored) {
    return Response.json({ error: "No key" }, { status: KEY_REMOVED_STATUS });
  }
  if (!stored.key) {
    await setKeyProblem(stored, "refused");
    return Response.json({ error: "Unreadable key" }, { status: 401 });
  }
  const headers = new Headers(init.headers);
  headers.set("x-api-key", stored.key);
  const answer = await fetch(url, { ...init, headers });
  if (!answer.ok) await noteProblem(stored, answer.clone());
  return answer;
}
