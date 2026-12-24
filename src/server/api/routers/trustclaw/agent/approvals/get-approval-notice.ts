import { z } from "zod";
import { env } from "~/env";

const heldCall = z.object({ title: z.string() });
const heldOutput = z.union([
  heldCall
    .extend({ status: z.literal("approval_required") })
    .transform(({ title }) => [{ title }]),
  z
    .object({ waitingForApproval: z.array(heldCall) })
    .transform(({ waitingForApproval }) => waitingForApproval),
]);

/** Text for channels that can't show an approval card, or null if not held. */
export function getApprovalNotice(output: unknown): string | null {
  const held = heldOutput.safeParse(output);
  if (!held.success) return null;
  return [
    ...held.data.map(({ title }) => `Needs your OK: ${title}`),
    `Review it at ${env.NEXT_PUBLIC_APP_URL}/dashboard`,
  ].join("\n");
}
