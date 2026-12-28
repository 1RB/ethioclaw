import moment from "moment";
import { env } from "~/env";

// Shared by all routes of the process, which are bundled apart.
const globalForShutdown = globalThis as typeof globalThis & {
  shutdown: { hasBegun: boolean } | undefined;
};

/** Hears of an update of the worker. Next.js then waits for what is under way. */
export function listenForShutdown(): void {
  if (globalForShutdown.shutdown || env.IS_WORKER !== "true") return;
  const shutdown = { hasBegun: false };
  globalForShutdown.shutdown = shutdown;
  process.once("SIGTERM", () => {
    shutdown.hasBegun = true;
  });
}

/** When a run that starts now has to end. */
export function startDeadline(): Date {
  listenForShutdown();
  return moment().add(env.RUN_TIME_LIMIT_SECONDS, "seconds").toDate();
}

export function isShuttingDown(): boolean {
  return globalForShutdown.shutdown?.hasBegun ?? false;
}

/**
 * Whether a run has to end after the step it is at: its time is up, or the
 * worker is being updated.
 */
export function isRunOver(deadline: Date): boolean {
  return isShuttingDown() || moment().isSameOrAfter(deadline);
}
