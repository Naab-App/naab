# AGENTS.md

## Cursor Cloud specific instructions

### Overview

Naab is a dental clinic management SPA (React 19 + Vite 7 + TypeScript). This is a **frontend-only** repository; the backend (`naab-be`) is a separate project. See `.cursor/rules/global.mdc` for all coding conventions.

The `convex/` directory is a **snapshot** of `naab-be-convex/convex` (runtime `api.js` for Vite + sources for type emit). TypeScript resolves **`@convex-be/*` against `convex-dist/convex/*`** so the app does not typecheck the full backend tree in the main program.

- After backend Convex changes: run **`bun run sync:convex`** (from the machine that has `naab-be-convex`; set `CONVEX_BE_CONVEX_DIR` if it is not a sibling of this repo). Commit updated `convex/` and `convex-dist/`.
- If you only adjusted FE patches under `convex/` manually, **`bun run emit:convex-types`** refreshes `convex-dist/` and copies `_generated` into `convex-dist/convex/_generated`.
- Keep **`src/lib/shared/errors.ts`** aligned with backend `ERROR_CODES` when adding new codes (also update the monorepo `shared/errors.ts` in `Naab/shared` if you still use that for other packages).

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
| Sync Convex from BE | `bun run sync:convex` |
| Emit Convex `convex-dist` only | `bun run emit:convex-types` |

### Environment Variables

Create a `.env` file in the project root with:

```
VITE_API_BASE_URL=http://localhost:5050
VITE_WHATSAPP_NUMBER=+1234567890
VITE_GOOGLE_OAUTH_CLIENT_ID=placeholder-client-id
```

**Optional:**

- `VITE_BUILD_HASH` — injected at build time for cache-busting and asset reload recovery (derived from env/git when unset; see [`vite.config.ts`](vite.config.ts)).

No `.env.example` is committed. Without `VITE_API_BASE_URL` pointing to a running backend, the app shows "Server Unavailable" on the sign-in page — this is expected behavior, not a build/config error.

### Local Backend (`naab-be`)

The backend repo (`Naab-App/naab-be`) runs on **port 5050** (Hono + Bun) with PostgreSQL on port 15432 via Docker Compose.

#### Cloning (SSH deploy key required)

The Cursor Cloud VM's git config rewrites all SSH URLs to HTTPS with the workspace access token, which only covers `naab-fe`. To clone `naab-be` you **must** bypass those rewrite rules:

```bash
# 1. Generate an SSH key (if not already present) and ask user to add it as a deploy key on naab-be
ssh-keygen -t ed25519 -C "cursor-cloud-agent" -f ~/.ssh/id_ed25519 -N ""
cat ~/.ssh/id_ed25519.pub  # user adds this to GitHub → naab-be → Settings → Deploy keys

# 2. Clone, bypassing global git URL rewrite rules
ssh-keyscan github.com >> ~/.ssh/known_hosts 2>/dev/null
GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null \
  GIT_SSH_COMMAND="ssh -i ~/.ssh/id_ed25519 -o StrictHostKeyChecking=no" \
  git clone git@github.com:Naab-App/naab-be.git /workspace/naab-be

# 3. Configure SSH for future git ops inside the cloned repo
cd /workspace/naab-be
git config core.sshCommand "ssh -i ~/.ssh/id_ed25519 -o StrictHostKeyChecking=no"
```

#### Docker setup (needed for PostgreSQL)

The Cloud Agent VM is a Docker container inside Firecracker — extra steps are required:

```bash
# Install Docker (if not already installed)
sudo install -m 0755 -d /etc/apt/keyrings
curl --retry 3 --retry-delay 5 -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update -qq
sudo apt-get install -y -qq docker-ce=5:28.5.2-1~ubuntu.24.04~noble docker-ce-cli=5:28.5.2-1~ubuntu.24.04~noble containerd.io docker-buildx-plugin docker-compose-plugin

# Configure for nested Docker (fuse-overlayfs + iptables-legacy)
sudo apt-get install -y -qq fuse-overlayfs
sudo mkdir -p /etc/docker
printf '%s\n' '{' '  "storage-driver": "fuse-overlayfs"' '}' | sudo tee /etc/docker/daemon.json
sudo update-alternatives --set iptables /usr/sbin/iptables-legacy
sudo update-alternatives --set ip6tables /usr/sbin/ip6tables-legacy

# Start Docker daemon
sudo dockerd &>/tmp/dockerd.log &
sleep 3
```

#### Backend setup steps

```bash
# 1. Install dependencies
cd /workspace/naab-be && bun install

# 2. Create .env (minimal working config — no external services needed for basic dev)
cat > /workspace/naab-be/.env << 'EOF'
NODE_ENV=development
PORT=5050
HOST=localhost
CORS_ORIGIN=http://localhost:3000
DATABASE_URL=postgresql://dms_user:dms_password@127.0.0.1:15432/dms_db
LOG_LEVEL=info
BETTER_AUTH_SECRET=cursor-cloud-dev-secret-key-32chars!!
BETTER_AUTH_URL=http://localhost:5050
EXPORTS_DIR=./storage/exports
EOF

# 3. Start PostgreSQL
cd /workspace/naab-be && sudo docker compose up -d

# 4. Push DB schema (non-interactive)
npx drizzle-kit push --force

# 5. Start backend (hot-reload)
bun run dev
```

#### Backend `.env` key values

| Variable             | Value                                                       | Notes                                     |
| -------------------- | ----------------------------------------------------------- | ----------------------------------------- |
| `PORT`               | `5050`                                                      | Must match frontend's `VITE_API_BASE_URL` |
| `CORS_ORIGIN`        | `http://localhost:3000`                                     | Frontend dev server URL                   |
| `DATABASE_URL`       | `postgresql://dms_user:dms_password@127.0.0.1:15432/dms_db` | Matches docker-compose.yml                |
| `BETTER_AUTH_SECRET` | Any 32+ char string                                         | Not production — any value works          |
| `BETTER_AUTH_URL`    | `http://localhost:5050`                                     | Backend's own URL                         |

AWS SES, Stripe, Google OAuth, S3 are all optional and gracefully degrade.

#### Test account creation

After creating a user via sign-up, email verification must be bypassed manually (no real email is sent without AWS SES credentials):

```sql
sudo docker exec dms-postgres psql -U dms_user -d dms_db -c "UPDATE \"user\" SET email_verified = true WHERE email = 'YOUR_EMAIL';"
```

After verification, navigate to `/sign-in` — the session from registration may still be active so the user may be auto-redirected to onboarding/dashboard.

### Known Issue

The pre-push hook (`bun run check` → `bun run build`) may fail on `prettier` due to pre-existing formatting drift in some files. If this blocks your push, either run `bun run format` first to fix formatting, or use `git push --no-verify` if you have not touched those files.

### Key Caveats

- The package manager is **bun** (not npm/pnpm/yarn). The lockfile is `bun.lock`.
- The Vite config sets `server.port: 5173` but `bun run dev` overrides it to port **3000** via the CLI flag.
- The pre-push hook (`.husky/pre-push`) runs `bun run check` then `bun run build`. Both must pass before pushing.
- There are no automated test suites (no test framework configured). Validation relies on `tsc`, `eslint`, and `prettier`.
- TanStack Router uses file-based routing in `src/routes/`. Running the dev server auto-generates `src/routeTree.gen.ts`.
