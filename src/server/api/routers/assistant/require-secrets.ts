import { TRPCError } from "@trpc/server";
import {
  describedFill,
  type TypedSecret,
} from "~/server/browser/browser-call.schema";
import { db } from "~/server/clients/db";
import { resolveSecrets } from "~/server/saved-logins/resolve-secrets";

/** Before anything is decided, so that a card with an empty field stays. */
export async function requireSecrets(
  instanceId: string,
  approvalId: string,
  typed: TypedSecret[] | undefined,
): Promise<TypedSecret[]> {
  const approval = await db.approval.findFirst({
    where: { id: approvalId, instanceId, toolName: "browser_fill" },
    select: { input: true },
  });
  const form = describedFill.safeParse(approval?.input);
  if (!form.success) return [];
  const secrets = await resolveSecrets(instanceId, form.data, typed);
  if (!secrets) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Fill in the private fields first",
    });
  }
  return secrets;
}
