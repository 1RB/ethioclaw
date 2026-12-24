/** What `describeOutcome` and `getToolFailure` say when only some calls failed. */
const PARTLY_DONE = /^(?:[^:]*: )?(?:\S+ )?[1-9]\d* of \d+(?:\.| went through)/;

/** Whether a failure still means that something was done. */
export function isPartlyDone(failure: string): boolean {
  return PARTLY_DONE.test(failure);
}
