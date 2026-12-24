import type { z } from "zod";
import { registerInput } from "~/components/account/account-form.schema";

export const newPasswordInput = registerInput.pick({ password: true });
export type NewPasswordInput = z.infer<typeof newPasswordInput>;
