import moment from "moment";
import type { PrivateField } from "~/server/browser/browser-call.schema";
import { db } from "~/server/clients/db";
import { makePassword } from "./make-password";
import { unseal } from "./seal";

/** A form can ask for it again on its next page, or after something else was wrong. */
const REUSE_MINUTES = 30;

/** The password for signing the user up on a site: the one made a moment ago, or new. */
export async function getMadePassword(
  instanceId: string,
  origin: string,
  made: NonNullable<PrivateField["made"]>,
): Promise<string> {
  const row = await db.savedLogin.findFirst({
    where: {
      instanceId,
      origin,
      isRejected: false,
      madeAt: { gt: moment().subtract(REUSE_MINUTES, "minutes").toDate() },
    },
    select: { password: true },
  });
  const known = row && unseal(row.password, `${instanceId} ${origin}`);
  const fits =
    known &&
    known.length <= made.length &&
    (made.symbols || /^[a-z\d]+$/i.test(known));
  return fits ? known : makePassword(made);
}
