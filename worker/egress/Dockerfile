FROM node:24-bookworm-slim
WORKDIR /egress
COPY is-public-address.mjs proxy.mjs ./
USER node
CMD ["node", "proxy.mjs"]
