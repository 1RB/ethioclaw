import { z } from "zod";
import type {
  DescribedFill,
  TypedSecret,
} from "~/server/browser/browser-call.schema";
import { db } from "~/server/clients/db";
import { findUsername } from "./find-username";
import { saveLogin } from "./save-login";

const signInResult = z.object({
  passwordAccepted: z.boolean().optional(),
});

interface SignIn {
  form: DescribedFill;
  /** What the user typed just now. What is missing came from the saved login. */
  typed: TypedSecret[];
  shouldRemember: boolean;
  output: Record<string, unknown>;
}

/** The password that counts from now on: the new one, if there is one. */
function findPassword({ form: { fields } }: SignIn): number {
  const isOwn = (kind: string) =>
    fields.findIndex(
      ({ private: asked }) => asked?.kind === kind && !asked.within,
    );
  const newest = isOwn("new-password");
  return newest >= 0 ? newest : isOwn("password");
}

/**
 * Keeps a password once the site took it, and stops using a saved one that is
 * wrong by now, which would otherwise lock the account. Cards and codes are never
 * kept. Returns the output, with whether it was saved if they asked for that.
 */
export async function noteSignIn(
  instanceId: string,
  signIn: SignIn,
): Promise<Record<string, unknown>> {
  const { form, typed, shouldRemember, output } = signIn;
  const index = findPassword(signIn);
  const asked = form.fields[index]?.private;
  if (!asked) return output;
  const { origin, kind } = asked;
  const accepted = signInResult.safeParse(output).data?.passwordAccepted;
  const password = typed.find(({ field }) => field === index)?.value;
  const canSave = !!password && shouldRemember && accepted === true;
  const isOutdated =
    kind === "new-password"
      ? accepted === true
      : !password && accepted === false;
  try {
    if (canSave) {
      const username = findUsername(form);
      await saveLogin({ instanceId, origin, username, password });
    } else if (isOutdated) {
      await db.savedLogin.updateMany({
        where: { instanceId, origin },
        data: { isRejected: true },
      });
    }
    return shouldRemember ? { ...output, passwordSaved: canSave } : output;
  } catch (error) {
    // The form itself went through.
    console.error("[browser] keeping a login failed:", error);
    return shouldRemember ? { ...output, passwordSaved: false } : output;
  }
}
