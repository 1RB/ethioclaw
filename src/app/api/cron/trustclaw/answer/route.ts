import { after, NextResponse } from "next/server";
import { answerWaiting } from "~/server/api/routers/trustclaw/agent/conversation/answer-waiting";
import { deliverMissedReplies } from "~/server/api/routers/trustclaw/agent/telegram/deliver-missed-replies";
import { authorizeCron } from "../authorize";
import { answerInput } from "./route.schema";

export const maxDuration = 300;

/**
 * Answers what waits for one instance in a fresh process: after a run that ran
 * out of time, and for messages whose run was killed.
 */
export async function POST(request: Request) {
  const refusal = authorizeCron(request);
  if (refusal) return refusal;

  const parsed = answerInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const { instanceId } = parsed.data;
  after(async () => {
    await deliverMissedReplies(instanceId);
    try {
      await answerWaiting(instanceId);
    } catch (error) {
      console.error("[cron/answer] answering failed:", error);
    }
  });
  return NextResponse.json({ status: "accepted" }, { status: 202 });
}
