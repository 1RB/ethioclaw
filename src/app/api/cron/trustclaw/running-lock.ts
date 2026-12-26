/** Begins the lock of a job whose run has begun. Others were only claimed. */
export const RUNNING_LOCK = "run:";

export function createRunningLock(): string {
  return RUNNING_LOCK + crypto.randomUUID();
}
