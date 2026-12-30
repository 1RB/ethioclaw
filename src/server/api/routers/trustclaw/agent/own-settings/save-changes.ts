import type { GateContext } from "../approvals/gate-context";
import { withInstanceLock } from "../conversation/with-instance-lock";
import { saveIdentity } from "../../save-identity";
import type { SettingChanges } from "./read-changes";

/** False if the reply isn't this run's any more, and then nothing changes. */
export function saveChanges(
  {
    instanceId,
    replyId,
    runId,
  }: Pick<GateContext, "instanceId" | "replyId" | "runId">,
  { name, writingStyle, timezone, model }: SettingChanges,
): Promise<boolean> {
  return withInstanceLock(instanceId, async (tx, { userId }) => {
    const reply = await tx.message.findFirst({
      where: { id: replyId, instanceId, runId },
      select: { id: true },
    });
    if (!reply) return false;
    if (name !== undefined || writingStyle) {
      await saveIdentity(tx, { instanceId, userId }, { name, ...writingStyle });
    }
    if (model) {
      await tx.composioClawInstance.update({
        where: { id: instanceId },
        data: { anthropicModel: model },
      });
    }
    if (timezone) {
      await tx.user.update({ where: { id: userId }, data: { timezone } });
    }
    return true;
  });
}
