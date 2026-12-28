FROM node:24-bookworm-slim
LABEL et.claw.worker=1
WORKDIR /egress
COPY is-public-address.mjs proxy.mjs ./
USER node
CMD ["node", "proxy.mjs"]
