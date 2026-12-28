import type {
  DescribedFill,
  TypedSecret,
} from "~/server/browser/browser-call.schema";
import { db } from "~/server/clients/db";
import { findUsername } from "./find-username";
import { seal, unseal } from "./seal";

/**
 * Saves a password that the app made up, before the site gets it: nobody else
 * knows it. What it takes the place of stays until the site took the new one.
 */
export async function keepMadePassword(
  instanceId: string,
  form: DescribedFill,
  secrets: TypedSecret[],
): Promise<void> {
  const index = form.fields.findIndex(({ private: asked }) => asked?.made);
  const origin = form.fields[index]?.private?.origin;
  const password = secrets.find(({ field }) => field === index)?.value;
  if (!origin || !password) return;
  const owner = `${instanceId} ${origin}`;
  const where = { instanceId_origin: { instanceId, origin } };
  const known = await db.savedLogin.findUnique({ where });
  if (known && unseal(known.password, owner) === password) return;
  const made = {
    password: seal(password, owner),
    madeAt: new Date(),
    isRejected: false,
  };
  await db.savedLogin.upsert({
    where,
    create: { instanceId, origin, username: findUsername(form), ...made },
    update: {
      ...made,
      // The first one stays, since a made one may never have been taken. One that
      // was refused is of no use any more.
      ...(known &&
        !known.previous &&
        !known.isRejected && { previous: known.password }),
    },
  });
}
