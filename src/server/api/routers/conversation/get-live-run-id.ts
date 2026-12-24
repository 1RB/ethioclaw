import moment from "moment";
import type { ComposioClawInstance } from "~/generated/prisma/client";
import { getStaleCutoff } from "../trustclaw/agent/run-status";

/** The id of the conversation run that is alive, or null. */
export function getLiveRunId({
  activeRunId,
  activeRunHeartbeatAt,
}: Pick<ComposioClawInstance, "activeRunId" | "activeRunHeartbeatAt">):
  | string
  | null {
  if (!activeRunId || !activeRunHeartbeatAt) return null;
  return moment(activeRunHeartbeatAt).isSameOrAfter(getStaleCutoff())
    ? activeRunId
    : null;
}
