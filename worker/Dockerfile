# The same app as on Vercel, for long runs. Built from the root of the repository.
FROM node:24-bookworm-slim AS build
# For cleaning up after updates, see worker/update.sh.
LABEL et.claw.worker=1
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile
COPY . .
ARG NEXT_PUBLIC_APP_URL
# Only so that the build passes its checks. The real values come from worker.env.
# It never touches the database: the build on Vercel keeps the tables up to date.
RUN NEXT_PUBLIC_APP_URL="$NEXT_PUBLIC_APP_URL" \
    BUILD_FOR_WORKER=1 NEXT_TELEMETRY_DISABLED=1 \
    BETTER_AUTH_SECRET=build-only-build-only-build-only-0 \
    COMPOSIO_API_KEY=build CRON_SECRET=build \
    DATABASE_URL=postgresql://build:build@127.0.0.1:1/build \
    sh -c 'pnpm exec prisma generate && pnpm exec next build'

FROM node:24-bookworm-slim
LABEL et.claw.worker=1
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/worker/tick.mjs ./tick.mjs
USER node
CMD ["node", "server.js"]
