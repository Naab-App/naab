FROM oven/bun:1 AS builder

WORKDIR /app

COPY package.json bun.lock turbo.json ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY naab-fe/package.json ./naab-fe/package.json
COPY naab-be/package.json ./naab-be/package.json
RUN bun install --frozen-lockfile

COPY packages ./packages
COPY naab-fe ./naab-fe

WORKDIR /app/naab-fe

ARG VITE_API_BASE_URL
ARG VITE_WHATSAPP_NUMBER
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_WHATSAPP_NUMBER=$VITE_WHATSAPP_NUMBER

RUN bunx vite build

FROM oven/bun:1

WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/naab-fe/dist ./dist
COPY --from=builder /app/naab-fe/server.ts ./server.ts

EXPOSE 3000

CMD ["bun", "run", "server.ts"]
