import type {
  DescribedFill,
  TypedSecret,
} from "~/server/browser/browser-call.schema";
import { findSavedLogin } from "./find-saved-login";
import { getMadePassword } from "./get-made-password";

/**
 * The values for a form's private fields: what was typed just now, or else the
 * password saved for that site, or one that the app makes up. Null if one is
 * missing.
 */
export async function resolveSecrets(
  instanceId: string,
  { fields }: DescribedFill,
  typed: TypedSecret[] = [],
): Promise<TypedSecret[] | null> {
  const values = new Map(typed.map(({ field, value }) => [field, value]));
  const secrets: TypedSecret[] = [];
  // Many forms want it twice.
  const made = new Map<string, string>();
  for (const [field, { private: asked }] of fields.entries()) {
    if (!asked) continue;
    if (asked.made) {
      const value =
        made.get(asked.origin) ??
        (await getMadePassword(instanceId, asked.origin, asked.made));
      made.set(asked.origin, value);
      secrets.push({ field, value });
      continue;
    }
    const value =
      values.get(field) ??
      (asked.kind === "password" && !asked.within
        ? (await findSavedLogin(instanceId, asked.origin))?.password
        : null);
    if (!value) return null;
    secrets.push({ field, value });
  }
  return secrets;
}
