import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),

    // Better Auth
    BETTER_AUTH_SECRET: z.string(),

    // Composio API (global key)
    COMPOSIO_API_KEY: z.string(),

    // Claude API. Without it the assistant says that it is paused. Never on the
    // worker, which asks Claude through this app
    ANTHROPIC_API_KEY: z.string().optional(),

    // Workers AI, for finding memories by meaning (optional - without both they
    // are found by their words). Not needed on the worker, which asks this app
    CLOUDFLARE_ACCOUNT_ID: z
      .string()
      .regex(/^[0-9a-f]{32}$/, "Use the account ID, 32 letters and digits")
      .optional(),
    CLOUDFLARE_AI_TOKEN: z.string().optional(),

    // Cloudflare R2, for files over 4 MB (optional - without these, small files are
    // kept in the database). Never on the worker, which asks this app
    R2_ACCOUNT_ID: z
      .string()
      .regex(/^[0-9a-f]{32}$/, "Use the account ID, 32 letters and digits")
      .optional(),
    R2_ACCESS_KEY_ID: z.string().optional(),
    R2_SECRET_ACCESS_KEY: z.string().optional(),
    R2_BUCKET: z.string().optional(),

    // What model calls may cost in a day (UTC), in estimated US dollars
    AI_DAILY_LIMIT_PER_USER_USD: z.coerce
      .number()
      .positive()
      .finite()
      .default(1),
    // Instead of the one above in an account's first 7 days
    AI_DAILY_LIMIT_NEW_USER_USD: z.coerce
      .number()
      .positive()
      .finite()
      .default(0.25),
    AI_DAILY_LIMIT_TOTAL_USD: z.coerce.number().positive().finite().default(15),

    // Telegram bot (optional - Telegram features disabled when missing)
    TELEGRAM_BOT_TOKEN: z.string().optional(),
    TELEGRAM_BOT_USERNAME: z.string().optional(),
    TELEGRAM_WEBHOOK_SECRET: z.string().optional(),

    // Database
    DATABASE_URL: z.string().url(),

    // Redis (optional - resumable streams disabled when missing; basic streaming still works)
    REDIS_URL: z.string().optional(),

    // Web push (optional - notifications are hidden unless all three are set)
    VAPID_PUBLIC_KEY: z.string().optional(),
    VAPID_PRIVATE_KEY: z.string().optional(),
    VAPID_SUBJECT: z
      .string()
      .regex(/^(mailto:|https:\/\/)/, "Use a mailto: or https:// address")
      .optional(),

    // Email through Resend (optional - "Forgot password?" is hidden unless both are set)
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().optional(),

    // "Continue with hello" (optional - the button is hidden unless both are set)
    HELLO_CLIENT_ID: z.string().optional(),
    HELLO_CLIENT_SECRET: z.string().optional(),

    // Cron auth. Required in production so unauthenticated callers can't hit
    // /api/cron/* endpoints. Vercel auto-injects this when crons are configured
    // in vercel.json; the trustclaw deploy CLI also generates one on first deploy.
    CRON_SECRET: z.string(),

    // A server of your own for long runs and the browser (optional, see worker/README.md)
    WORKER_URL: z.string().url().optional(),
    // Set on that server only: runs stay in this process instead of being passed on
    IS_WORKER: z.enum(["true", "false"]).default("false"),
    // Which version this is. Vercel sets it, and the worker follows it
    VERCEL_GIT_COMMIT_SHA: z.string().optional(),
    // How long one run may take. Vercel ends a function after 300 seconds
    RUN_TIME_LIMIT_SECONDS: z.coerce.number().int().min(30).default(240),
    // Where the worker's Chromium listens, such as ws://browser:3000
    BROWSER_WS_URL: z.string().url().optional(),
  },
  client: {
    NEXT_PUBLIC_APP_URL: z.string().url(),
  },
  runtimeEnv: {
    // Server
    NODE_ENV: process.env.NODE_ENV,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    COMPOSIO_API_KEY: process.env.COMPOSIO_API_KEY,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID,
    CLOUDFLARE_AI_TOKEN: process.env.CLOUDFLARE_AI_TOKEN,
    // On Cloudflare it is usually the same account.
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID?.trim()
      ? process.env.R2_ACCOUNT_ID
      : process.env.CLOUDFLARE_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_BUCKET: process.env.R2_BUCKET,
    AI_DAILY_LIMIT_PER_USER_USD: process.env.AI_DAILY_LIMIT_PER_USER_USD,
    AI_DAILY_LIMIT_NEW_USER_USD: process.env.AI_DAILY_LIMIT_NEW_USER_USD,
    AI_DAILY_LIMIT_TOTAL_USD: process.env.AI_DAILY_LIMIT_TOTAL_USD,
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
    TELEGRAM_BOT_USERNAME: process.env.TELEGRAM_BOT_USERNAME,
    TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET,
    DATABASE_URL: process.env.DATABASE_URL,
    REDIS_URL: process.env.REDIS_URL,
    CRON_SECRET: process.env.CRON_SECRET,
    WORKER_URL: process.env.WORKER_URL,
    IS_WORKER: process.env.IS_WORKER,
    VERCEL_GIT_COMMIT_SHA: process.env.VERCEL_GIT_COMMIT_SHA,
    RUN_TIME_LIMIT_SECONDS: process.env.RUN_TIME_LIMIT_SECONDS,
    BROWSER_WS_URL: process.env.BROWSER_WS_URL,
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
    VAPID_SUBJECT: process.env.VAPID_SUBJECT,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    HELLO_CLIENT_ID: process.env.HELLO_CLIENT_ID,
    HELLO_CLIENT_SECRET: process.env.HELLO_CLIENT_SECRET,

    // Client URL resolution:
    //  - dev: derive from PORT so `PORT=3001 pnpm dev` just works
    //  - prod with explicit override: use NEXT_PUBLIC_APP_URL
    //  - on Vercel: fall back to the auto-injected canonical URL so self-hosters
    //    don't need to set anything (VERCEL_PROJECT_PRODUCTION_URL is the
    //    stable production domain; VERCEL_URL is the per-deployment URL)
    NEXT_PUBLIC_APP_URL:
      process.env.NODE_ENV === "development"
        ? `http://localhost:${process.env.PORT ?? "3000"}`
        : (process.env.NEXT_PUBLIC_APP_URL ??
          (process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
            : process.env.VERCEL_URL
              ? `https://${process.env.VERCEL_URL}`
              : undefined)),
  },
  // SKIP_ENV_VALIDATION is for local lint/typecheck without a full .env.
  // Never honour it in production — security-critical secrets like
  // CRON_SECRET and BETTER_AUTH_SECRET must always be present at runtime.
  skipValidation:
    !!process.env.SKIP_ENV_VALIDATION && process.env.NODE_ENV !== "production",
  emptyStringAsUndefined: true,
});
