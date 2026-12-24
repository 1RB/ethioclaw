import { z } from "zod";

export const signInFormInput = z.object({
  username: z.string().trim().min(1, "Enter your username"),
  password: z.string().min(1, "Enter your password"),
});

export type SignInFormInput = z.infer<typeof signInFormInput>;
