FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.13.1 --activate
WORKDIR /app

COPY pnpm-workspace.yaml package.json ./
COPY packages/engine/package.json ./packages/engine/
COPY optionlens-backend/package.json ./optionlens-backend/

RUN pnpm install --filter optionlens-backend...

COPY packages/engine ./packages/engine
COPY optionlens-backend ./optionlens-backend

RUN pnpm --filter @optionlens/engine build
RUN pnpm --filter optionlens-backend build

EXPOSE 4000
CMD ["node", "optionlens-backend/dist/main.js"]
