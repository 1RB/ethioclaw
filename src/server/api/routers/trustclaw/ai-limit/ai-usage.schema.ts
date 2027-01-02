import { z } from "zod";

/** The database gives these as bigint. */
const micros = z.coerce.number().int().nonnegative();

const ownKeyProblem = z.enum(["refused", "no_credit"]);
export type OwnKeyProblem = z.infer<typeof ownKeyProblem>;

/** How someone's own Claude key stands. */
export const ownKeyState = z.enum(["works", ...ownKeyProblem.options]);
export type OwnKeyState = z.infer<typeof ownKeyState>;

export const aiUsageRow = z.object({
  /** When the account was made. Null if it was deleted meanwhile. */
  createdAt: z.coerce.date().nullable(),
  userMicros: micros,
  totalMicros: micros,
  /** Null if they have none. */
  ownKey: ownKeyState.nullable(),
  /** A call went to it in the last few minutes. */
  isOwnKeyBusy: z.boolean(),
});
export type AiUsageRow = z.infer<typeof aiUsageRow>;
