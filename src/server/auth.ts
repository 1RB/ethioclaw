import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { after } from "next/server";
import { db } from "~/server/clients/db";
import { env } from "~/env";
import { isRedisConfigured } from "./clients/redis";
import { endOutdatedSession } from "./email/end-outdated-session";
import { finishPasswordReset } from "./email/finish-password-reset";
import { isEmailConfigured } from "./email/is-email-configured";
import { sendResetLink } from "./email/send-reset-link";
import { rateLimitStorage } from "./rate-limit-storage";

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.NEXT_PUBLIC_APP_URL,
  trustedOrigins: [
    "http://localhost:3000",
    env.NEXT_PUBLIC_APP_URL,
    // Custom production domains — both apex and www variants
    "https://ethioclaw.com",
    "https://www.ethioclaw.com",
    "https://claw.et",
    "https://www.claw.et",
    // Vercel auto-injected URLs (preview deploys, project production URL)
    ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
      : []),
    ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
  ],
  logger: {
    // What comes with some of them is the email address that was typed
    log: (level, message, ...details: unknown[]) => {
      const log = level === "error" ? console.error : console.warn;
      log(
        `[auth] ${message}`,
        ...details.filter((detail) => detail instanceof Error),
      );
    },
  },
  database: prismaAdapter(db, { provider: "postgresql" }),
  databaseHooks: { session: { create: { after: endOutdatedSession } } },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    ...(isEmailConfigured() && { sendResetPassword: sendResetLink }),
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    onPasswordReset: ({ user }) => finishPasswordReset(user.id),
  },
  emailVerification: {
    sendOnSignUp: false,
  },
  plugins: [
    username({
      usernameValidator: (username) => {
        if (typeof username !== "string") return false;
        if (username !== username.trim()) return false;
        if (username.length < 3 || username.length > 30) return false;
        if (username.includes(" ")) return false;
        // alphanumeric, hyphens, underscores only
        return /^[a-zA-Z0-9_-]+$/.test(username);
      },
    }),
    nextCookies(),
  ],
  session: {
    expiresIn: 30 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/username": {
        window: 10,
        max: 5,
      },
      "/sign-in/email": {
        window: 10,
        max: 5,
      },
      "/sign-up/email": {
        window: 60,
        max: 5,
      },
      "/request-password-reset": {
        window: 60,
        max: 5,
      },
      "/reset-password": {
        window: 60,
        max: 10,
      },
    },
    ...(isRedisConfigured() && { customStorage: rateLimitStorage }),
  },
  advanced: {
    // Emails. An answer that waited for one would tell who has an account
    backgroundTasks: { handler: (task) => after(task) },
    ipAddress: {
      ipAddressHeaders: ["x-forwarded-for", "x-real-ip"],
    },
  },
});

export type Session = typeof auth.$Infer.Session;
