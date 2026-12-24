import moment from "moment";
import type { Message, MessageRunStatus } from "~/generated/prisma/client";

export type RunStatus = MessageRunStatus;

export const HEARTBEAT_MS = 10_000;
/** Several missed heartbeats. A run silent for this long was killed or frozen. */
const STALE_AFTER_SECONDS = 45;

export function getStaleCutoff(): Date {
  return moment().subtract(STALE_AFTER_SECONDS, "seconds").toDate();
}

/** A run whose process was killed can't say so itself, so its silence does. */
export function getRunStatus({
  runStatus,
  heartbeatAt,
}: Pick<Message, "runStatus" | "heartbeatAt">): RunStatus {
  if (runStatus !== "running") return runStatus;
  return heartbeatAt && heartbeatAt >= getStaleCutoff() ? "running" : "stopped";
}
