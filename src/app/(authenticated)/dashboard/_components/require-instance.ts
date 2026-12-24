import { redirect } from "next/navigation";
import { trpcServer } from "~/clients/trpc/server";

/** Pages of the assistant need one. /dashboard creates it, or offers to start again. */
export async function requireInstance() {
  const { hasInstance } = await trpcServer.api.trustclaw.getStatus();
  if (!hasInstance) redirect("/dashboard");
}
