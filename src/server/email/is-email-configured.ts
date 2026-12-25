import { env } from "~/env";

export function isEmailConfigured(): boolean {
  return !!env.RESEND_API_KEY && !!env.EMAIL_FROM;
}
