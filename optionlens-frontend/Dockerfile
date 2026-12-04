FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.13.1 --activate
WORKDIR /app

COPY pnpm-workspace.yaml package.json ./
COPY optionlens-frontend/package.json ./optionlens-frontend/

RUN pnpm install --filter optionlens-frontend...

COPY optionlens-frontend ./optionlens-frontend

RUN pnpm --filter optionlens-frontend build

EXPOSE 3000
CMD ["pnpm", "--filter", "optionlens-frontend", "start"]
