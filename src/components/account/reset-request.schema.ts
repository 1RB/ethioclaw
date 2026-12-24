import { z } from "zod";
import { registerInput } from "./account-form.schema";

export const resetRequestInput = z.object({ email: registerInput.shape.login });
export type ResetRequestInput = z.infer<typeof resetRequestInput>;
