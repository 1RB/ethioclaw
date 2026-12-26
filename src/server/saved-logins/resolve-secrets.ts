import type {
  DescribedFill,
  TypedSecret,
} from "~/server/browser/browser-call.schema";
import { findSavedLogin } from "./find-saved-login";

/**
 * The values for a form's private fields: what was typed just now, or else the
 * password saved for that site. Null if one is missing.
 */
export async function resolveSecrets(
  instanceId: string,
  { fields }: DescribedFill,
  typed: TypedSecret[] = [],
): Promise<TypedSecret[] | null> {
  const values = new Map(typed.map(({ field, value }) => [field, value]));
  const secrets: TypedSecret[] = [];
  for (const [field, { private: asked }] of fields.entries()) {
    if (!asked) continue;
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
