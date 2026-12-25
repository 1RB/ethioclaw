import { errors } from "jose";

/** For the log. Never the message, which can hold what hello sent. */
export function describeError(error: unknown): string {
  if (error instanceof errors.JOSEError) return error.code;
  return error instanceof Error ? error.name : "unknown";
}
