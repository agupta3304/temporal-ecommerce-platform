# Multi-stage image: install exact dependencies and compile TypeScript in the build stage; copy only production dependencies and compiled JavaScript into the smaller runtime stage. The container runs as the non-root node user.
﻿FROM node:22-bookworm-slim AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src

RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/lib ./lib

USER node

CMD ["node", "lib/worker.js"]
