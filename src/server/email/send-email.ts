import { z } from "zod";
import { env } from "~/env";

const TIMEOUT_MS = 10_000;

/** Its `message` can name the address, so that is left out. */
const resendError = z.object({ name: z.string() });

interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Sends it through Resend. False if it didn't go out. Without an answer in time
 * it may have, so that is true. Never logs what is in it.
 */
export async function sendEmail(email: Email): Promise<boolean> {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: env.EMAIL_FROM, ...email }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return true;
    const error = resendError.safeParse(
      await response.json().catch(() => null),
    );
    console.error(
      `[email] refused: ${response.status} ${error.data?.name ?? ""}`,
    );
  } catch (error) {
    console.error(
      `[email] not sent: ${error instanceof Error ? error.name : "unknown"}`,
    );
    return error instanceof Error && error.name === "TimeoutError";
  }
  return false;
}
