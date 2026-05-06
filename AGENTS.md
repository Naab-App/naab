# AGENTS.md

## Cursor Cloud specific instructions

### Overview

Naab is a dental clinic management SPA (React 19 + Vite 8 + TypeScript). This is a **frontend-only** repository; the backend (`naab-be-convex`) is a separate Convex project. See `.cursor/rules/global.mdc` for all coding conventions.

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
VITE_CONVEX_URL=http://127.0.0.1:3210
VITE_CONVEX_SITE_URL=http://127.0.0.1:3211
VITE_WHATSAPP_NUMBER=+1234567890
VITE_GOOGLE_OAUTH_CLIENT_ID=placeholder-client-id
VITE_ENABLE_GOOGLE_OAUTH=true
```

**Optional:**

- `VITE_BUILD_HASH` - injected at build time for cache-busting and asset reload recovery (derived from env/git when unset; see [`vite.config.ts`](vite.config.ts)).

No `.env.example` is committed. The app talks to Convex directly through `VITE_CONVEX_URL`; there is no legacy REST `VITE_API_BASE_URL` and no S3 upload endpoint. File uploads use Convex `_storage` via backend mutations.

### Local Backend (`naab-be-convex`)

The backend repo (`Naab-App/naab-be-convex`) runs a self-hosted Convex stack:

- Convex backend on `http://127.0.0.1:3210`
- Convex HTTP actions/site on `http://127.0.0.1:3211`
- Dashboard on `http://127.0.0.1:6791`
- Postgres on host port `5433`

#### Cloning (SSH deploy key required)

The Cursor Cloud VM's git config rewrites all SSH URLs to HTTPS with the workspace access token, which only covers `naab-fe`. To clone `naab-be-convex` you **must** bypass those rewrite rules:

```bash
# 1. Generate an SSH key (if not already present) and ask user to add it as a deploy key on naab-be-convex
ssh-keygen -t ed25519 -C "cursor-cloud-agent" -f ~/.ssh/id_ed25519 -N ""
cat ~/.ssh/id_ed25519.pub  # user adds this to GitHub -> naab-be-convex -> Settings -> Deploy keys

# 2. Clone, bypassing global git URL rewrite rules
ssh-keyscan github.com >> ~/.ssh/known_hosts 2>/dev/null
GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null \
  GIT_SSH_COMMAND="ssh -i ~/.ssh/id_ed25519 -o StrictHostKeyChecking=no" \
  git clone git@github.com:Naab-App/naab-be-convex.git /workspace/naab-be-convex

# 3. Configure SSH for future git ops inside the cloned repo
cd /workspace/naab-be-convex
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
cd /workspace/naab-be-convex && bun install

# 2. Create .env from the Convex example and fill in secrets
cp .env.example .env

# 3. Start the self-hosted Convex stack
bun run selfhost:up

# 4. Generate the self-hosted admin key, put it in .env, then sync function env
bun run selfhost:admin-key
bun run env:sync

# 5. Start Convex dev/codegen
bun run dev
```

#### Backend `.env` key values

| Variable | Value | Notes |
| --- | --- | --- |
| `POSTGRES_URL` | `postgresql://convex:PASSWORD@postgres:5432` | Convex backend container connects to Postgres |
| `CONVEX_CLOUD_ORIGIN` | `http://127.0.0.1:3210` | Frontend `VITE_CONVEX_URL` should match this |
| `CONVEX_SITE_ORIGIN` / `CONVEX_SITE_URL` | `http://127.0.0.1:3211` | Frontend `VITE_CONVEX_SITE_URL` should match this |
| `INSTANCE_SECRET` | 64 hex chars | Self-hosted Convex instance secret |
| `CONVEX_SELF_HOSTED_URL` | `http://127.0.0.1:3210` | CLI/deployment only |
| `CONVEX_SELF_HOSTED_ADMIN_KEY` | generated by `bun run selfhost:admin-key` | CLI/deployment only |

AWS SES is used only for transactional email. File uploads, exports, bug-report replays, avatars, clinic logos, patient photos, and stock images use Convex `_storage`; S3/object storage is not part of the current stack.

#### Test account creation

Email verification is handled by Convex functions and SES. Without valid `AWS_SES_*` values synced to the Convex deployment, sign-up flows that send email will return the configured Convex error rather than using the old Postgres/SQL bypass path.

### Known Issue

The pre-push hook (`bun run check` -> `bun run build`) may fail on `prettier` due to pre-existing formatting drift in some files. If this blocks your push, either run `bun run format` first to fix formatting, or use `git push --no-verify` if you have not touched those files.

### Key Caveats

- The package manager is **bun** (not npm/pnpm/yarn). The lockfile is `bun.lock`.
- The Vite dev server runs on port **3000** by default (`VITE_DEV_PORT` can override it).
- The pre-push hook (`.husky/pre-push`) runs `bun run check` then `bun run build`. Both must pass before pushing.
- There are no automated test suites (no test framework configured). Validation relies on `tsc`, `eslint`, and `prettier`.
- TanStack Router uses file-based routing in `src/routes/`. Running the dev server auto-generates `src/routeTree.gen.ts`.
