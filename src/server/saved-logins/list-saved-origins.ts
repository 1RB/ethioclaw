import { describedFill } from "~/server/browser/browser-call.schema";
import { findSavedLogin } from "./find-saved-login";

/** The sites a form asks a password for that has been saved already. */
export async function listSavedOrigins(
  instanceId: string,
  input: Record<string, unknown>,
): Promise<string[]> {
  const fields = describedFill.safeParse(input).data?.fields ?? [];
  const origins = new Set(
    fields.flatMap(({ private: asked }) =>
      asked?.kind === "password" && !asked.within ? [asked.origin] : [],
    ),
  );
  const saved = await Promise.all(
    [...origins].map(async (origin) =>
      (await findSavedLogin(instanceId, origin)) ? [origin] : [],
    ),
  );
  return saved.flat();
}
