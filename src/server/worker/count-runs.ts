// Shared by all routes of the process, which are bundled apart.
const globalForRuns = globalThis as typeof globalThis & {
  runCount: number | undefined;
};

/** How many runs this process is at, so that an update of the worker can wait. */
export function getRunCount(): number {
  return globalForRuns.runCount ?? 0;
}

export function countRun<Result>(run: Promise<Result>): Promise<Result> {
  globalForRuns.runCount = getRunCount() + 1;
  return run.finally(() => {
    globalForRuns.runCount = getRunCount() - 1;
  });
}
