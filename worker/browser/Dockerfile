# Keep this version the same as playwright-core in the app's package.json.
FROM mcr.microsoft.com/playwright:v1.66.1-noble
WORKDIR /browser
RUN npm init -y >/dev/null && npm install --no-fund --no-audit playwright-core@1.66.1
COPY server.mjs ./
USER pwuser
CMD ["node", "server.mjs"]
