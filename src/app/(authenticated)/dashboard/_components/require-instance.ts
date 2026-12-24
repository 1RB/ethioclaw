import { redirect } from "next/navigation";
import { trpcServer } from "~/clients/trpc/server";

/** Sends people without an assistant back to onboarding. */
export async function requireInstance() {
  const { hasInstance } = await trpcServer.api.trustclaw.getStatus();
  if (!hasInstance) redirect("/dashboard");
}
