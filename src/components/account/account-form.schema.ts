import { z } from "zod";

// Mirrors the limits of ~/server/auth.ts
export const registerInput = z.object({
  login: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter your email")
    .email("That doesn't look like an email address"),
  password: z
    .string()
    .min(8, "Use 8 characters or more")
    .max(128, "Use 128 characters or fewer"),
});

export const signInInput = z.object({
  /** An email or a username. A username can't contain an @, so they never mix. */
  login: z.string().trim().min(1, "Enter your email or username"),
  password: z.string().min(1, "Enter your password"),
});

/** The same fields for both, so that switching keeps what was typed. */
export type AccountInput = z.infer<typeof signInInput>;
