/** A retry that must not run. The message is shown to the user as it is. */
export class RunConflictError extends Error {
  override name = "RunConflictError";
}
