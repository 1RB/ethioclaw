import { env } from "~/env";
import { db } from "~/server/clients/db";
import { claimResetEmail } from "./claim-reset-email";
import { getResetEmail } from "./reset-email";
import { sendEmail } from "./send-email";

interface ResetLink {
  user: { id: string; email: string };
  token: string;
}

/**
 * Emails the link to choose a new password. Better Auth's own `url` isn't used:
 * it can carry an address to go on to that whoever asked has chosen.
 */
export async function sendResetLink({ user, token }: ResetLink): Promise<void> {
  try {
    const claimId = await claimResetEmail(user.id);
    if (!claimId) return;
    const link = new URL("/reset-password", env.NEXT_PUBLIC_APP_URL);
    link.searchParams.set("token", token);
    const isSent = await sendEmail({
      to: user.email,
      ...getResetEmail(link.href),
    });
    if (!isSent) await db.verification.deleteMany({ where: { id: claimId } });
  } catch (error) {
    console.error(
      `[email] no reset link: ${error instanceof Error ? error.name : "unknown"}`,
    );
  }
}
