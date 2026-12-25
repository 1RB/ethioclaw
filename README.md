# claw.et

**Text me. I'll claw it.**

claw.et (say "claw it") is a personal AI assistant you text like a friend. There is one conversation. You write what you need, as messy as you like, and it answers, works in the apps you connected, and asks before it sends, changes or deletes anything.

It runs on the web, is made for phones first, and can sit on the Home Screen like any other app. You can also text it through a Telegram bot.

## What it does

- **One conversation.** Send several messages in a row and they are answered as one. Reply to a message, react, edit it, unsend it, search, add photos, or correct the assistant while it works.
- **Asks first.** Sending, changing, deleting, booking, paying and running code wait on a card in the conversation. You can change the text of an email in the card. What you approve is exactly what runs. This is on by default and can be turned off in Settings.
- **Your apps.** Gmail, Google Calendar, Slack, Notion, GitHub and the others that [Composio](https://composio.dev) offers. You connect each one yourself, and can disconnect it under Apps.
- **Panels.** Ask for a tracker, a checklist or a dashboard. It appears in the conversation and is kept under Info.
- **Schedules and a brief.** Tasks that repeat, and a daily brief if you want one. How exact the time is depends on the host, see [Good to know](#good-to-know).
- **Memory.** It remembers lasting facts. You can read, add and delete them under Memory.
- **Crew.** Specialists with a role of their own that it hands work to, or that you `@mention`.
- **Voice.** Dictation and a spoken conversation, in browsers with speech recognition.
- **Activity.** A list of what it did, in plain words.
- **Notifications.** On your device or in Telegram, when a reply is ready or something needs your approval and the app is closed.

The assistant's name and writing style can be changed in Settings.

## How it handles your things

- **Passwords.** Most apps connect through OAuth on their own page, handled by Composio, which holds the access. This app doesn't store it.
- **Approvals fail closed.** Only actions that are known to just read run by themselves. Everything else is held, and so is anything it can't tell apart.
- **Code** runs in a separate Composio environment, not on your device, and needs your approval too.
- **Messages** go to the Claude API to be answered. Conversations, memories and schedules are stored in your Postgres database.
- **It can be wrong.** Read a card before you approve it.

## Run it on your computer

You need Node 22, [pnpm](https://pnpm.io) and a Postgres database with the [pgvector](https://github.com/pgvector/pgvector) extension.

```bash
pnpm install
cp .env.example .env       # fill in the required variables below
pnpm prisma db push        # creates the tables
pnpm dev                   # http://localhost:3000
```

Memory needs embeddings through Vercel AI Gateway. On your computer, run `vercel link && vercel env pull` for a short-lived token, or set `AI_GATEWAY_API_KEY`.

## Put it online

[DEPLOY.md](./DEPLOY.md) goes through it on Vercel step by step, with the optional parts: Telegram, notifications, password resets and "Continue with hello".

`pnpm build` also applies the database schema, and accepts losing data where a change needs that. Use `pnpm build:local` to only build.

The `cli/` folder holds the deploy command of TrustClaw, the project this one grew out of. Don't use it here: it doesn't recognize this repository and puts TrustClaw online instead.

### Environment variables

| Variable | What it is for |
|---|---|
| `NEXT_PUBLIC_APP_URL` | The address people use. In development it can stay blank |
| `DATABASE_URL` | Postgres with pgvector |
| `BETTER_AUTH_SECRET` | Signs sessions. 32 random characters or more |
| `COMPOSIO_API_KEY` | Connecting and using apps |
| `CRON_SECRET` | Protects `/api/cron/*` |
| `ANTHROPIC_API_KEY` | The language models. Without it the assistant says that it is paused |
| `REDIS_URL` _(optional)_ | Picks up a reply again after a lost connection, and makes sign-in limits hold across processes |
| `AI_DAILY_LIMIT_PER_USER_USD` _(optional)_ | What one person's model calls may cost in a day, in estimated US dollars. Default 1 |
| `AI_DAILY_LIMIT_NEW_USER_USD` _(optional)_ | The same for an account in its first 7 days. Default 0.25 |
| `AI_DAILY_LIMIT_TOTAL_USD` _(optional)_ | The same for everyone together. Default 15 |
| `RESEND_API_KEY`, `EMAIL_FROM` _(optional)_ | Emails a link when someone forgot their password |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` _(optional)_ | Notifications |
| `HELLO_CLIENT_ID`, `HELLO_CLIENT_SECRET` _(optional)_ | "Continue with hello" |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET` _(optional)_ | The Telegram bot |

[`.env.example`](./.env.example) says where to get each of them.

## Good to know

- **Schedules.** `vercel.json` checks for due tasks once a day, which is all that Vercel's free plan allows. The assistant knows this and doesn't promise a time it can't keep. A check every minute lifts it.
- **Long work.** A request may take 5 minutes at most. If messages still wait when the time runs low, a new request goes on with them.
- **Limits.** Sign-in, sign-up and AI use are limited. Calls to Composio are not, and there is no billing. Think about that before you let strangers in.

## How it is built

[Next.js 15](https://nextjs.org) with React 19, [tRPC](https://trpc.io), [Prisma](https://prisma.io) on Postgres, [Better Auth](https://www.better-auth.com/), [Tailwind CSS](https://tailwindcss.com) with [shadcn/ui](https://ui.shadcn.com), and the [AI SDK](https://ai-sdk.dev). Models run on the Claude API, embeddings through Vercel AI Gateway, and app tools through Composio.

```
Web ─────────┐
Telegram ────┼──▶ Next.js: tRPC API and the assistant ──▶ Postgres (pgvector)
Schedule ────┘                                       ├──▶ Claude API
                                                     ├──▶ AI Gateway (embeddings)
                                                     ├──▶ Composio (apps)
                                                     └──▶ Redis (optional)
```

[CONTRIBUTING.md](./CONTRIBUTING.md) has the setup for working on it, the layout of the code and the conventions.

## License

MIT, see [LICENSE](./LICENSE). claw.et is built on [TrustClaw](https://github.com/ComposioHQ/trustclaw) by Composio, which was inspired by [OpenClaw](https://github.com/openclaw/openclaw).

For security issues, email [sarah@composio.dev](mailto:sarah@composio.dev) and don't open a public issue.
