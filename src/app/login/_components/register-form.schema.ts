import { z } from "zod";

// Mirrors the limits enforced in ~/server/auth.ts
export const registerFormInput = z.object({
  name: z.string().trim().min(1, "Enter your name"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter your email")
    .email("Enter a valid email address"),
  username: z
    .string()
    .trim()
    .min(3, "Use at least 3 characters")
    .max(30, "Use 30 characters or fewer")
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "Use only letters, numbers, hyphens and underscores",
    ),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(128, "Use 128 characters or fewer"),
});

export type RegisterFormInput = z.infer<typeof registerFormInput>;
