# Deploy EthioClaw for Dad + Friends

Prepped and ready. When you get home, this is a 10-minute deploy.

## What You Need (3 things)

1. **Neon Postgres DB** → https://neon.tech (free tier, 500MB). Create project → copy connection string.
2. **Composio API Key** → https://dashboard.composio.dev/login?flow=developer. Sign up → Settings → API Keys → Generate.
3. **Claude API Key** → https://platform.claude.com. All models run there, so without it the assistant only says that it is paused. See "Paying for the AI" below.

Optional:
- **Telegram Bot** → message @BotFather, get token + username (only if you want them texting their agents)

## Deploy Steps

### 1. Fill in the env file

Open `/home/ray/trustclaw/.env` and replace the `YOUR_..._HERE` placeholders with your real keys. Secrets are already generated for you.

```bash
# Replace these three (required):
DATABASE_URL=postgresql://...   # your neon connection string
COMPOSIO_API_KEY=sk-...         # your composio key
ANTHROPIC_API_KEY=sk-ant-...    # your claude api key

# Optional:
TELEGRAM_BOT_TOKEN=...           # only if you want telegram
TELEGRAM_BOT_USERNAME=yourbot_bot
```

### 2. Login to Vercel

```bash
cd /home/ray/trustclaw
npx vercel login
```

### 3. Deploy

```bash
npx vercel --prod
```

It will ask if you want to link to an existing project → select **No**, create new. It auto-detects Next.js.

### 4. Add env vars to Vercel

After first deploy, go to your project in the Vercel dashboard → Settings → Environment Variables, and paste in the same values from `.env`:

- `DATABASE_URL`
- `BETTER_AUTH_SECRET`
- `COMPOSIO_API_KEY`
- `CRON_SECRET`
- `NEXT_PUBLIC_APP_URL` (set to your deployed URL, e.g. `https://ethioclaw-xyz.vercel.app`)
- `ANTHROPIC_API_KEY`
- `REDIS_URL` (recommended if strangers can sign up, see Limits)
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET` (optional)
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (optional, for notifications)
- `RESEND_API_KEY`, `EMAIL_FROM` (optional, so that people can reset a forgotten password)
- `HELLO_CLIENT_ID`, `HELLO_CLIENT_SECRET` (optional, for "Continue with hello")

Then redeploy:

```bash
npx vercel --prod
```

Done. Give your dad the URL, he types a first message, adds an email and password, and gets his answer. There is nothing to set up.

## Limits (Hobby Tier)

- Cron jobs: once per day max (already set to daily in `vercel.json`). The same cron answers messages whose run was killed. Until it comes, opening the app or sending a message does too
- Reminders can't come at a set time with one check a day. The assistant says so and puts them on a list, unless the person agrees to the time of the check. A cron that runs every minute lifts this
- Sign-in and sign-up attempts are limited per address. Without `REDIS_URL` each server process counts for itself, so the limit is looser than it looks
- AI use has a daily limit, so that a stranger can't run up your bill: 1 US dollar for each person, 0.25 in an account's first 7 days, and 15 for everyone together, estimated from the tokens. Set `AI_DAILY_LIMIT_PER_USER_USD`, `AI_DAILY_LIMIT_NEW_USER_USD` and `AI_DAILY_LIMIT_TOTAL_USD` to change them. The count starts again at midnight UTC. At the limit the assistant says so and calls no model. A call that has begun is finished, so a day can end slightly above it. Set a spending limit in the Claude Console too
- The prices behind that estimate are in `src/server/api/routers/trustclaw/ai-limit/model-prices.ts`. Compare them with [the Claude price list](https://platform.claude.com/docs/en/about-claude/pricing) now and then
- Function timeout: 5 minutes, so an agent turn gets 4. A server of your own lifts this to an hour, adds a browser and checks for due tasks every minute: see [worker/README.md](worker/README.md)
- If you need faster crons or longer timeouts later: Vercel Pro is $20/mo

## Paying for the AI

Replies are paid by the token through the Claude API. A Claude subscription doesn't cover them by itself, but Max ($100 a month) and Ultra ($200 a month) come with API credits:

1. On claude.ai, open Settings → Billing and find "API credits". New subscribers see it after 7 days.
2. Link a Claude Console organization. You can't change it yourself afterwards.
3. In the Claude Console, make a workspace for this app, give it a monthly spend limit, and create an API key in it. The limit counts by calendar month, and credits by billing cycle.
4. Set it as `ANTHROPIC_API_KEY` and redeploy.

Leave auto-reload off if you only want to use the credits. Unused ones expire at the end of each billing cycle, and new ones stop when the plan ends. [The full rules](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers).

- **How far it goes:** divide the credits by the days that are left, and set `AI_DAILY_LIMIT_TOTAL_USD` a little below that. The default of 15 fits $200 over 13 days. For a full month it is about 6.
- **When credits run out, or without a key:** nobody loses anything. The assistant answers that it is paused, keeps the message, and works again once there is credit.
- **To pause it yourself:** remove `ANTHROPIC_API_KEY` and redeploy.
- **To move to another provider:** change the provider in `src/server/clients/ai-model.ts`, the names in `allowed-models.schema.ts`, `prisma/schema.prisma` and `model-settings.tsx`, the prices in `ai-limit/model-prices.ts`, and the check in `src/lib/system-status.ts`. Saved choices of a model that is gone switch to the default, unless `getUsedModel` names another.

## If You Want Telegram

After deploy, set your bot webhook:

```bash
curl -X POST "https://api.telegram.org/bot<TOKEN>/setWebhook" \
  -d "url=https://your-app.vercel.app/api/telegram-webhook" \
  -d "secret_token=<TELEGRAM_WEBHOOK_SECRET>"
```

Edited messages arrive by default. If you ever set `allowed_updates`, include both `message` and `edited_message`.

`NEXT_PUBLIC_APP_URL` has to be the address the app can reach itself at: when a reply runs into the time limit, the app calls itself there to go on.

## If You Want Notifications

Without these, notifications are hidden. People who linked Telegram get the notice there.

1. Make a pair of keys. This needs only Node:

```bash
node -e 'const j=require("crypto").generateKeyPairSync("ec",{namedCurve:"P-256"}).privateKey.export({format:"jwk"}),b=x=>Buffer.from(x,"base64url");console.log("VAPID_PUBLIC_KEY="+Buffer.concat([Buffer.from([4]),b(j.x),b(j.y)]).toString("base64url")+"\nVAPID_PRIVATE_KEY="+j.d)'
```

2. Add both lines it prints to your environment variables, along with `VAPID_SUBJECT`, which is `mailto:` and your email address or an `https://` address. Then redeploy.

Keep the same keys from then on. New ones end every existing subscription. On iPhone and iPad, notifications only work once the app is on the Home Screen.

## If You Want Larger Files

Without this, files are kept in the database: up to 4 MB each and 50 MB per person. With a Cloudflare R2 bucket it is 50 MB each and 2 GB per person. Files that are in the database already stay there and keep working.

1. In the Cloudflare dashboard open R2 Object Storage, and create a bucket such as `ethioclaw-files`. Leave public access off.
2. On the R2 page, under "Manage API tokens", create an API token with the permission "Object Read & Write", and apply it to this bucket only. Copy the Access Key ID and the Secret Access Key. They are shown once.
3. In the bucket's Settings, under CORS policy, add this with the address of your app. Browsers send files straight to the bucket, and without the rule they can't:

```json
[
  {
    "AllowedOrigins": ["https://your-app.vercel.app"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

4. Add `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_BUCKET` to your environment variables on Vercel, and `R2_ACCOUNT_ID` if the bucket is in another account than `CLOUDFLARE_ACCOUNT_ID`. Then redeploy: which address a page may send files to is fixed when the app is built.

The origin has to match exactly, without a slash at the end. Add one for each address people use. The keys never go on the worker, which asks the app for an address for each file. If you turn R2 off again, files in the bucket can't be opened until it is back.

## If You Want Password Resets

Without these, "Forgot password?" is hidden, and someone who forgets theirs is locked out.

1. Sign up at https://resend.com and add a domain you own under Domains. A subdomain such as `mail.example.com` is fine.
2. Add the DNS records it shows where your domain is managed, then press Verify. It can take from a few minutes to a day. Without a verified domain, Resend only delivers to your own address.
3. Leave click tracking and open tracking off for that domain. Click tracking rewrites the link in the email, and the link is as good as a password for an hour.
4. Under API Keys, make a key with "Sending access" only.
5. Add `RESEND_API_KEY` and `EMAIL_FROM`, such as `EthioClaw <hello@mail.example.com>`, to your environment variables, then redeploy.

The link goes to `NEXT_PUBLIC_APP_URL`, so that has to be the address people use. It works once, for an hour, and signs out every other device. One person gets at most 3 of these emails an hour. If none arrive, look for `[email]` in the logs.

## If You Want "Continue with hello"

[hello](https://hello.et) is an account people can use in several apps. Signing in with it needs no new password.

1. Set `NEXT_PUBLIC_APP_URL` to the address people use. hello leads back to that one address only, so the button is hidden on any other.
2. Signed in to hello, open https://app.hello.et/developers/new. The landing address is `<NEXT_PUBLIC_APP_URL>/api/auth/oauth2/callback/hello` and the sign-out address is `<NEXT_PUBLIC_APP_URL>/api/hello/backchannel`.
3. Add the app's ID and secret to your environment variables as `HELLO_CLIENT_ID` and `HELLO_CLIENT_SECRET`, then redeploy.
4. Finish the domain check there and send the app for review. Until it is approved, only its developer and testers can sign in.

hello has to have checked the email address, or the sign-in is refused. Someone who already has an account with that address gets into it. Nobody checks addresses here, so that account might have been made by someone else. Unless a password reset has proven the address before, joining ends its password, every session, a linked Telegram chat and notifications, disconnects its apps, pauses its scheduled tasks and turns approvals back on. The messages stay, and the app tells them what ended. Signing out of hello, or disconnecting the app there, signs them out here on every device. If a sign-in fails, look for `[hello]` and `[auth]` in the logs. `[auth]` with `status 401` means that hello refused the ID or the secret.

## Testing

Once deployed, sign up at `https://your-app.vercel.app` → type a message, then an email and password. Each user gets their own isolated instance, memory, and tool connections.
