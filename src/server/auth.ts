import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { genericOAuth, username } from "better-auth/plugins";
import { after } from "next/server";
import { z } from "zod";
import { db } from "~/server/clients/db";
import { env } from "~/env";
import { isRedisConfigured } from "./clients/redis";
import { endOutdatedSession } from "./email/end-outdated-session";
import { finishPasswordReset } from "./email/finish-password-reset";
import { isEmailConfigured } from "./email/is-email-configured";
import { sendResetLink } from "./email/send-reset-link";
import { getHelloUser } from "./hello/get-hello-user";
import { HELLO_DISCOVERY_URL } from "./hello/hello-provider";
import { prepareAccount } from "./hello/prepare-account";
import { returnFromHello } from "./hello/return-from-hello";
import { rateLimitStorage } from "./rate-limit-storage";

const answer = z.object({ status: z.number() });

/** An error, or the status of a refused request. Never what was typed or sent. */
function describeDetail(detail: unknown): Array<Error | string> {
  if (detail instanceof Error) return [detail];
  const refused = answer.safeParse(detail);
  return refused.success ? [`status ${refused.data.status}`] : [];
}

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
      log(`[auth] ${message}`, ...details.flatMap(describeDetail));
    },
  },
  database: prismaAdapter(db, { provider: "postgresql" }),
  databaseHooks: {
    session: { create: { after: endOutdatedSession } },
    account: { create: { before: prepareAccount } },
  },
  account: { updateAccountOnSignIn: false },
  hooks: { before: returnFromHello },
  onAPIError: { errorURL: `${env.NEXT_PUBLIC_APP_URL}/login` },
  // hello joins an account by its email and in no other way
  disabledPaths: ["/oauth2/link", "/link-social"],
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
    ...(env.HELLO_CLIENT_ID && env.HELLO_CLIENT_SECRET
      ? [
          genericOAuth({
            config: [
              {
                providerId: "hello",
                discoveryUrl: HELLO_DISCOVERY_URL,
                clientId: env.HELLO_CLIENT_ID,
                clientSecret: env.HELLO_CLIENT_SECRET,
                authentication: "basic",
                pkce: true,
                scopes: ["openid", "profile", "email"],
                getUserInfo: getHelloUser,
              },
            ],
          }),
        ]
      : []),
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
    // As long as the sign-in itself is good for. Making an account at hello takes a while
    cookies: { state: { attributes: { maxAge: 10 * 60 } } },
    // Emails. An answer that waited for one would tell who has an account
    backgroundTasks: { handler: (task) => after(task) },
    ipAddress: {
      ipAddressHeaders: ["x-forwarded-for", "x-real-ip"],
    },
  },
});

export type Session = typeof auth.$Infer.Session;
