import { NextResponse } from "next/server";
import { authorizeCron } from "~/app/api/cron/trustclaw/authorize";
import { env } from "~/env";
import { getRunCount } from "~/server/worker/count-runs";

/**
 * For worker/update.sh: the app says which version it is, and the worker how many
 * runs an update would end.
 */
export function GET(request: Request) {
  const refusal = authorizeCron(request);
  if (refusal) return refusal;
  return NextResponse.json({
    commit: env.VERCEL_GIT_COMMIT_SHA ?? null,
    runs: getRunCount(),
  });
}
