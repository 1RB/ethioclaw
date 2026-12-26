import { db } from "~/server/clients/db";

const BEAT_MS = 60_000;

/**
 * Keeps the locks of jobs that run fresh, since one that is ten minutes old counts
 * as left behind by a dead process. Returns how to end it.
 */
export function startLockHeartbeat(
  jobIds: string[],
  lockedBy: string,
): () => void {
  const beat = async () => {
    try {
      await db.cronJob.updateMany({
        where: { id: { in: jobIds }, lockedBy },
        data: { lockedAt: new Date() },
      });
    } catch (error) {
      console.error("[cron/execute] renewing the locks failed:", error);
    }
  };
  const timer = setInterval(() => void beat(), BEAT_MS);
  timer.unref();
  return () => clearInterval(timer);
}
