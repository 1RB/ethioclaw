# EthioClaw

**Your AI that does things while you sleep. _Securely._**

A 24/7 personal AI assistant with 1000+ tools via **OAuth** and **sandboxed execution**. Built on the ideas behind OpenClaw, rebuilt from scratch for security. Talks to you on the web or Telegram, remembers what matters, and handles recurring work on autopilot.

> 🚀 **Self-host on Vercel** - one command, ~2 minutes. See below.

[Demo Video](https://x.com/sarahfim/status/2022518658048888916)
[Open Source Launch Video](https://x.com/sarahfim/status/2053989393036145121)


---

## ⚡ Deploy your own in seconds


## ⚡ EthioClaw

A 24/7 personal AI assistant with 1000+ tools via **OAuth** and **sandboxed execution**.
### Or use the CLI

```bash
npx @composio/trustclaw deploy
```

That's it. The CLI handles the entire flow.

**Prerequisites:**

- A [Vercel account](https://vercel.com) (`npx vercel login` once)
- A [GitHub account](https://github.com) (`gh auth login` once)
- A free [Composio API key](https://dashboard.composio.dev/login?next=%2F~%2Fproject%2Fsettings%2Fapi-keys&flow=developer) (install the cli `curl -fsSL https://composio.dev/install | bash`)

- A [Claude API key](https://platform.claude.com), added to the project as `ANTHROPIC_API_KEY`. Until then the assistant says that it is paused. `DEPLOY.md` shows how to pay for it with the credits of a Max or Ultra plan

- For memory that is found by its meaning, a free [Cloudflare](https://dash.cloudflare.com) account: add `CLOUDFLARE_ACCOUNT_ID` and a Workers AI token as `CLOUDFLARE_AI_TOKEN`. Without them memories are found by their words, and recordings and drawing don't work

- For files over 4 MB, a [Cloudflare R2](https://dash.cloudflare.com) bucket, see `DEPLOY.md`. Without one, small files are kept in the database

---

## ✨ Why EthioClaw

| | |
|---|---|
| 🔐 **OAuth Only** | Apps connect through OAuth, so their passwords are never seen or stored here. |
| ⚡ **Zero Setup** | Type a message, add an email and password, and it is being answered. No API keys or config files. |
| 💤 **Works While You Sleep** | Schedule tasks and let your agent handle them on autopilot. |
| ☁️ **Sandboxed Execution** | Every action runs in an isolated cloud environment that's gone when the task is done. |

### What it can do

- **One conversation:** text it like a friend. Send several messages in a row, react, reply to one, edit or unsend, and correct it while it works
- **Approvals:** sending, deleting, booking, paying and running code are held on the server until you approve the exact action. Tap the card or just write "yes, send it". Change the text in the card first if you like (on by default; you can switch it off in Settings)
- **Panels:** ask for a tracker, dashboard or checklist and it appears in the conversation, kept up to date and one tap away
- **Crew:** specialists your assistant delegates to, or that you `@mention`
- **Files:** send it pictures, PDFs, documents, sheets, archives, voice messages and videos. It reads them, and makes files and pictures of its own, on the web and in Telegram
- **Voice:** dictation and hands-free conversation in browsers with speech recognition
- **Activity:** a plain-language log of everything it did
- **Notifications:** when something needs you or a long task is done, on your phone or in Telegram (optional, see `DEPLOY.md`)
- Chat with Claude in a Next.js dashboard or via a Telegram bot
- Long-term memory backed by Postgres + pgvector
- 3-layer context management (pruning, memory flush, summarization compaction) so conversations can run indefinitely
- 1000+ Composio tool integrations (Gmail, GitHub, Slack, Notion, Linear, Calendar, Drive, Stripe, HubSpot, …) gated by the user's connected accounts
- Cron-scheduled agent runs for recurring tasks
- Email and password login via Better Auth, or [hello](https://hello.et)

---

## 🛡 Security model

EthioClaw is a deliberate response to the security problems with running AI agents locally:

| | EthioClaw | Vanilla local agents |
|---|---|---|
| **Setup** | Seconds | Hours of config |
| **Credentials** | Encrypted, managed by Composio | Plaintext in local config |
| **Code Execution** | Remote sandbox | On your local machine |
| **Integrations** | OAuth, 1000+ apps | Manual API key setup per app |
| **Skill Security** | Managed tool surface | Unvetted public registry |
| **Audit Trails** | Full action log | None |
| **Revocation** | One click | Find and delete config files |

The design choices:

- **No raw API keys handed to the agent** - Composio brokers OAuth for every tool
- **No code runs on your machine** - every tool call executes in an isolated remote environment
- **No long-lived shell access** - destructive prompt injection from a scraped email can't `rm -rf` your laptop because the agent doesn't have a shell on your laptop

---

## 🏗 Architecture

```
┌──────────────┐    ┌──────────────────────────────────────────┐
│  Web (Next)  │───▶│             Next.js App                  │
│   Telegram   │───▶│  ┌────────────────────────────────────┐  │
│     Cron     │───▶│  │  tRPC API + agent runtime          │  │
└──────────────┘    │  │  (conversation → ToolLoopAgent)   │  │
                    │  └─────────┬──────────────────────────┘  │
                    │            │                              │
                    │   ┌────────┼─────────┬──────────┐        │
                    │   ▼        ▼         ▼          ▼        │
                    │ Postgres  Redis  Workers AI  Composio    │
                    │ (pgvector)      (embeddings)             │
                    └──────────────────────────────────────────┘
```

### Tech stack

- [Next.js 15](https://nextjs.org) (App Router) + React 19
- [tRPC](https://trpc.io) for all backend logic
- [Better Auth](https://www.better-auth.com/) (email and password)
- [Prisma](https://prisma.io) + Postgres + [pgvector](https://github.com/pgvector/pgvector)
- [Vercel AI SDK](https://sdk.vercel.ai), with Claude, and [bge-m3](https://developers.cloudflare.com/workers-ai/models/bge-m3/) on Cloudflare Workers AI for embeddings
- [Composio SDK](https://composio.dev) for tool integrations
- [Tailwind CSS](https://tailwindcss.com) + [shadcn/ui](https://ui.shadcn.com)
- Redis (resumable streams, optional)

---

## ⚠️ Before deploying to production

### Heads-up about the Vercel free (Hobby) plan

EthioClaw runs fine on the free Hobby plan, but Vercel applies two limits that affect the agent:

- **Cron jobs can only run once per day**, and even then they fire anywhere within a 60-minute window of the scheduled hour. Any cron expression more frequent than daily (e.g. hourly, every-30-min) **fails at deploy time** on Hobby. The CLI auto-adjusts `vercel.json` to a daily schedule when it detects you're on Hobby.
- **Functions are capped at 300s (5 min)** — long-running agent turns may time out.

To get **per-minute cron precision** and **up to 800s (~13 min) per function**, upgrade to [Vercel Pro](https://vercel.com/pricing) and re-run the CLI (or manually flip `vercel.json` back to `* * * * *` + bump `maxDuration`).

### Limits before strangers sign up

Sign-in and sign-up attempts are limited, and AI use has a daily limit for each person and for everyone together (see `DEPLOY.md`). There is **no** limit on Composio calls and no billing. Before opening signups to anyone but yourself / a trusted handful of people, consider adding:

- A rate limiter on the chat + cron endpoints (e.g. [Upstash Rate Limit](https://upstash.com/docs/oss/sdks/ts/ratelimit/overview), [Vercel WAF Rate Limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting))
- A per-user cap on tool calls enforced server-side
- Billing or invite-only signup if you want to recoup costs

---

## 🧰 Manual setup (local dev)

If you'd rather skip the deploy CLI and run EthioClaw locally:

```bash
pnpm install
cp .env.example .env       # fill in DATABASE_URL, BETTER_AUTH_SECRET, COMPOSIO_API_KEY, ANTHROPIC_API_KEY, CRON_SECRET
pnpm prisma db push        # apply schema (Postgres + pgvector required)
pnpm dev                   # http://localhost:3000
```

For Telegram, point your bot's webhook at `<NEXT_PUBLIC_APP_URL>/api/telegram-webhook` with `TELEGRAM_WEBHOOK_SECRET` as the secret token.

### Required env vars

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres + pgvector connection string |
| `BETTER_AUTH_SECRET` | Session signing key (32+ random bytes) |
| `COMPOSIO_API_KEY` | Composio tool integrations |
| `ANTHROPIC_API_KEY` | The language models. Without it the assistant says that it is paused |
| `CRON_SECRET` | Auth for `/api/cron/*` routes (auto-injected on Vercel) |
| `REDIS_URL` _(optional)_ | Resumable streams, and sign-in limits that hold across processes |
| `RESEND_API_KEY`, `EMAIL_FROM` _(optional)_ | Emails a link when someone forgot their password, see `DEPLOY.md` |
| `HELLO_CLIENT_ID`, `HELLO_CLIENT_SECRET` _(optional)_ | "Continue with hello", see `DEPLOY.md` |
| `AI_DAILY_LIMIT_PER_USER_USD` _(optional)_ | What one person's model calls may cost in a day, in estimated US dollars. Default 1 |
| `AI_DAILY_LIMIT_NEW_USER_USD` _(optional)_ | The same for an account in its first 7 days, so that throwaway accounts can't use up everyone's limit as easily. Default 0.25 |
| `AI_DAILY_LIMIT_TOTAL_USD` _(optional)_ | The same for everyone together. Default 15 |
| `TELEGRAM_BOT_TOKEN` _(optional)_ | Telegram bot |
| `TELEGRAM_BOT_USERNAME` _(optional)_ | Telegram bot |
| `TELEGRAM_WEBHOOK_SECRET` _(optional)_ | Telegram webhook auth |

See [`.env.example`](./.env.example) for the full template.

---

## 🤝 Contributing

Bug reports, feature ideas, and PRs all welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup, project layout, coding conventions, and the PR checklist.

For security issues, email [sarah@composio.dev](mailto:sarah@composio.dev) directly - please don't open a public issue.

## 📝 License

MIT - see [LICENSE](./LICENSE).

Built on top of [Composio](https://composio.dev). Inspired by [OpenClaw](https://github.com/openclaw/openclaw), rebuilt for security.
