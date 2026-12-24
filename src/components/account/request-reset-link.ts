import { authClient } from "~/clients/auth/react";
import { getRequestOptions, TOO_MANY } from "./request-limits";

/** Asks for the email. Returns what went wrong, never whether there is an account. */
export async function requestResetLink(email: string): Promise<string | null> {
  try {
    const { error } = await authClient.requestPasswordReset(
      { email },
      getRequestOptions(),
    );
    if (!error) return null;
    if (error.status === 429) return TOO_MANY;
    return error.status === 400
      ? "Resetting a password by email isn't available here."
      : "That didn't work. Try again.";
  } catch {
    return "No connection. Try again.";
  }
}
