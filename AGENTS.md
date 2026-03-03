# AGENTS.md

## Cursor Cloud specific instructions

### Overview

Naab is a dental clinic management SPA (React 19 + Vite 7 + TypeScript). This is a **frontend-only** repository; the backend (`naab-be`) is a separate project. See `.cursor/rules/global.mdc` for all coding conventions.

### Quick Reference

| Task         | Command                   |
| ------------ | ------------------------- |
| Install deps | `bun install`             |
| Dev server   | `bun run dev` (port 3000) |
| Lint         | `bun run lint`            |
| Lint + fix   | `bun run lint:fix`        |
| Type check   | `bun run tsc`             |
| Format check | `bun run format:check`    |
| All checks   | `bun run check`           |
| Build        | `bun run build`           |

### Environment Variables

Create a `.env` file in the project root with:

```
VITE_API_BASE_URL=http://localhost:5050
VITE_WHATSAPP_NUMBER=+1234567890
VITE_GOOGLE_OAUTH_CLIENT_ID=placeholder-client-id
```

No `.env.example` is committed. Without `VITE_API_BASE_URL` pointing to a running backend, the app shows "Server Unavailable" on the sign-in page — this is expected behavior, not a build/config error.

### Local Backend (`naab-be`)

The backend repo can be cloned alongside this project for full-stack local development. It runs on **port 5050** (Hono + Bun) with PostgreSQL on port 15432 via Docker Compose.

**Setup summary (if backend is needed):**

1. Clone `naab-be` into `/workspace/naab-be` (requires SSH deploy key or repo access)
2. `cd /workspace/naab-be && bun install`
3. Create `/workspace/naab-be/.env` (ask the user for credentials — includes DB, Stripe, AWS, Google OAuth, etc.)
4. `sudo docker compose up -d` (starts PostgreSQL on port 15432)
5. `npx drizzle-kit push --force` (pushes schema to DB; `--force` skips interactive confirmation)
6. `bun run dev` (starts backend with hot reload)

**Test account:** After creating a user via sign-up, email verification must be bypassed manually:

```sql
sudo docker exec dms-postgres psql -U dms_user -d dms_db -c "UPDATE \"user\" SET email_verified = true WHERE email = 'YOUR_EMAIL';"
```

Email OTP delivery requires real AWS SES credentials and will not work with placeholder values.

### Known Issue

The pre-push hook (`bun run check` → `bun run build`) may fail on `prettier` due to pre-existing formatting drift in some files. If this blocks your push, either run `bun run format` first to fix formatting, or use `git push --no-verify` if you have not touched those files.

### Key Caveats

- The package manager is **bun** (not npm/pnpm/yarn). The lockfile is `bun.lock`.
- The Vite config sets `server.port: 5173` but `bun run dev` overrides it to port **3000** via the CLI flag.
- The pre-push hook (`.husky/pre-push`) runs `bun run check` then `bun run build`. Both must pass before pushing.
- There are no automated test suites (no test framework configured). Validation relies on `tsc`, `eslint`, and `prettier`.
- TanStack Router uses file-based routing in `src/routes/`. Running the dev server auto-generates `src/routeTree.gen.ts`.
