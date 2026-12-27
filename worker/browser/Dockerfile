# Keep this version the same as playwright-core in the app's package.json.
FROM mcr.microsoft.com/playwright:v1.66.1-noble
LABEL et.claw.worker=1
WORKDIR /browser
# Noto for Amharic. The image has FreeSerif for it, which would win and looks wrong
# beside the letters without serifs, so its fonts aren't used at all.
RUN apt-get update && apt-get install -y --no-install-recommends fonts-noto-core && rm -rf /var/lib/apt/lists/*
RUN echo '<fontconfig><selectfont><rejectfont><glob>/usr/share/fonts/truetype/freefont/*</glob></rejectfont></selectfont></fontconfig>' > /etc/fonts/local.conf && fc-cache -f
RUN npm init -y >/dev/null && npm install --no-fund --no-audit playwright-core@1.66.1
COPY server.mjs ./
USER pwuser
CMD ["node", "server.mjs"]
