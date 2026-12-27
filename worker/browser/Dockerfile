# Keep this version the same as playwright-core in the app's package.json.
FROM mcr.microsoft.com/playwright:v1.66.1-noble
LABEL et.claw.worker=1
WORKDIR /browser
# Amharic letters, which the image has no font for.
RUN apt-get update && apt-get install -y --no-install-recommends fonts-noto-core && rm -rf /var/lib/apt/lists/*
RUN npm init -y >/dev/null && npm install --no-fund --no-audit playwright-core@1.66.1
COPY server.mjs ./
USER pwuser
CMD ["node", "server.mjs"]
