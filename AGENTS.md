# AGENTS.md

## Cursor Cloud specific instructions

### Overview

Naab is a dental clinic management SPA (React 19 + Vite 7 + TypeScript). This repo is **frontend-only**; app data and auth go through **Convex** (see the `naab-be-convex` project in the workspace). See `.cursor/rules/global.mdc` for coding conventions.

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

Create a `.env` in the project root. Values are read at build time (Vite). Required keys are validated in [`src/config/env.ts`](src/config/env.ts):

```
VITE_WHATSAPP_NUMBER=+1234567890
VITE_GOOGLE_OAUTH_CLIENT_ID=your-google-oauth-client-id
VITE_CONVEX_URL=https://<deployment>.convex.cloud
```

Local Convex dev: run `npx convex dev` from `naab-be-convex` and set `VITE_CONVEX_URL` to the URL it prints (often `http://127.0.0.1:3210`).

**Optional (Sentry and release metadata):**

- `VITE_SENTRY_DSN` — enables Sentry (errors, performance, replay, logs, metrics). If unset, Sentry stays disabled.
- `VITE_SENTRY_ENVIRONMENT` — Sentry environment label (defaults to `development` when unset).
- `VITE_BUILD_HASH` — release suffix in Sentry (`naab-fe@<hash>`); defaults to `dev` when unset.

**Optional (Sentry source maps on `vite build`):** set `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, and `SENTRY_PROJECT` in the environment used for production builds so the Vite plugin can upload source maps (see [`vite.config.ts`](vite.config.ts)).

No committed `.env.example`. If `VITE_CONVEX_URL` is missing or wrong, Convex-powered screens will not load data as expected.

### Known Issue

The pre-push hook (`bun run check` → `bun run build`) may fail on `prettier` due to pre-existing formatting drift in some files. If this blocks your push, either run `bun run format` first to fix formatting, or use `git push --no-verify` if you have not touched those files.

### Key Caveats

- The package manager is **bun** (not npm/pnpm/yarn). The lockfile is `bun.lock`.
- The Vite config sets `server.port: 5173` but `bun run dev` overrides it to port **3000** via the CLI flag.
- The pre-push hook (`.husky/pre-push`) runs `bun run check` then `bun run build`. Both must pass before pushing.
- There are no automated test suites (no test framework configured). Validation relies on `tsc`, `eslint`, and `prettier`.
- TanStack Router uses file-based routing in `src/routes/`. Running the dev server auto-generates `src/routeTree.gen.ts`.
