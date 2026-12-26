import { db } from "~/server/clients/db";

/**
 * Makes the jobs' locks those of this process and returns which ones it got. A
 * second request for the same jobs gets none.
 */
export async function takeOverJobs(
  jobIds: string[],
  { from, to }: { from: string; to: string },
): Promise<Set<string>> {
  const taken = await db.cronJob.updateManyAndReturn({
    where: { id: { in: jobIds }, lockedBy: from },
    data: { lockedBy: to },
    select: { id: true },
  });
  return new Set(taken.map(({ id }) => id));
}
