FROM oven/bun:1 AS builder

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

ARG VITE_CONVEX_URL
ARG VITE_WHATSAPP_NUMBER
ARG VITE_GOOGLE_OAUTH_CLIENT_ID
ENV VITE_CONVEX_URL=$VITE_CONVEX_URL
ENV VITE_WHATSAPP_NUMBER=$VITE_WHATSAPP_NUMBER
ENV VITE_GOOGLE_OAUTH_CLIENT_ID=$VITE_GOOGLE_OAUTH_CLIENT_ID

RUN bunx vite build

FROM oven/bun:1

WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/dist ./dist
COPY server.ts ./server.ts

EXPOSE 3000

CMD ["bun", "run", "server.ts"]
