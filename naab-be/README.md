# naab-be-convex

Convex backend rewrite for Naab.

## Install

```bash
bun install
```

## Local development

### Self-hosted Docker stack

The recommended local setup is Docker Compose. It runs:

- Postgres for Convex persistence
- the self-hosted Convex backend
- the Convex dashboard

Use `.env` as the single backend env file. Start from `.env.example`:

```bash
cp .env.example .env
```

For local Docker, keep `POSTGRES_URL` pointed at `postgres:5432` and set
`POSTGRES_PASSWORD` to the same password used in that URL. For AWS RDS, set
`POSTGRES_URL` to the RDS cluster endpoint instead, for example
`postgresql://USER:PASSWORD@HOST:5432?sslmode=require`. Convex expects a
cluster URL here, not a URL with `/DB_NAME`.

The required runtime values are:

- `POSTGRES_URL`
- `CONVEX_CLOUD_ORIGIN`
- `CONVEX_SITE_ORIGIN`
- `CONVEX_SITE_URL`
- `INSTANCE_SECRET`
- SES email credentials (`AWS_SES_*`), Google OAuth, and JWT/JWKS function values listed below
  (**no** S3 or other object-storage bucket variables - uploads use Convex `_storage`)

Most other Compose values, such as local ports, Docker image tags, logging, and
dashboard URL, have defaults in `docker-compose.yml` and do not need to be in
the handoff env unless DevOps wants to override them.

Start the local stack with:

```bash
bun run selfhost:up
```

The services are available at:

- Convex backend: `http://127.0.0.1:3210`
- Convex HTTP actions/site: `http://127.0.0.1:3211`
- Dashboard: `http://127.0.0.1:6791`
- Postgres from the Windows host: `localhost:5433`

The Compose file intentionally exposes Postgres on host port `5433` so it does
not collide with a PostgreSQL service installed on Windows at `5432`. Inside
Docker, Convex connects to Postgres on `postgres:5432`.

### Self-hosted deployment: logs and health checks

#### Health endpoints

The Compose stack exposes two HTTP fronts:

- **Convex deployment API (port `3210`, `CONVEX_CLOUD_ORIGIN`)** — The self-hosted Convex backend serves **`GET /version`** itself. `docker-compose.yml` uses `curl http://localhost:3210/version` for the `backend` service healthcheck. Point ELB (or similar) target groups that front **3210** at **`GET /version`** and expect a **2xx** response when the stack is ready.

- **Convex HTTP actions / site (port `3211`, `CONVEX_SITE_ORIGIN`)** — Routes defined in `convex/http.ts` are served here. This repo registers **`GET /version`** as well; it returns JSON `{ "status": "ok", "service": "naab-be-convex", "version": "<release>" }` from `convex/lib/naabBackendVersion.ts` (keep that string aligned with root `package.json` **`version`**). Use this endpoint if your load balancer probes the site origin instead of the deployment API port.

#### What is normal in logs (expected)

**S3 warning —** Convex is not configured with `S3_STORAGE_*` buckets, so it uses local paths under `/convex/data` (for example your EFS mount). That warning is **informational**, not a failure.

**Postgres —** A line like `Connected to Postgres database: naab-dev-convex` means the database link is **good**.

**Red ERROR lines right after startup —** Messages such as “Search indexes bootstrapping and not yet available” and “Table count unavailable while bootstrapping” appear while search/index workers spin up. The backend treats some of these as expected during bootstrap. Shortly after, you should see `SearchIndexBoostrapWorker finished!` and **`backend listening on 0.0.0.0:3210`** — that is the real **“we’re up”** signal.

**WARN … UDF fetch unrestricted —** Common self-hosted Convex warning when you are not behind a dedicated outbound proxy. It is a **security posture note**, not a crash.

**ELB health checks —** ELB-HealthChecker hitting **`GET /http/`** and getting **404** can look alarming, but your site target group health check may allow **2xx–4xx**, so **404** can still count as healthy for that group. For the **API** target group on **3210**, the **`/version`** check returning **2xx** is what matters (those requests may show on different log lines than probes against the site port).

#### Internet noise (not your app)

**l9scan / leakix.net —** Automated vulnerability scanners hit public load balancers. Convex correctly returns **404** for random paths (`.env`, `graphql`, `swagger`, etc.). Those lines are **noise**, not proof that those endpoints exist or that anything leaked.

Generate the self-hosted Convex admin key:

```bash
bun run selfhost:admin-key
```

Then put the generated admin key in `.env` on the machine that runs Convex CLI
commands:

```bash
CONVEX_SELF_HOSTED_URL=http://127.0.0.1:3210
CONVEX_SELF_HOSTED_ADMIN_KEY=<admin key from selfhost:admin-key>
```

These two values are for CLI/deployment operations only. They are not Postgres
or RDS settings, and they do not need to be injected into the running Convex
backend container.

Do not keep `CONVEX_DEPLOYMENT=...` in `.env` when using the self-hosted
backend. The Convex CLI rejects mixed cloud and self-hosted deployment config.

### Convex function environment

All **binary uploads** (patient attachments, avatars/logos/stock images, exports,
bug-report replays) use Convex **`_storage`**. There is **no** S3 (or R2/MinIO)
bucket configuration or S3 presigned URL flow in this backend - files stay on the
Convex deployment.

Transactional email uses **Amazon SES** only (`AWS_SES_*`). Those credentials are
unrelated to file storage.

Function values in `.env` are **not** applied to your Convex deployment until
you sync them. After creating or editing `.env`, run:

```bash
bun run env:sync
```

That syncs only the function-level keys used by this app, including
`SITE_URL`, `CONVEX_SITE_URL`, SES, Google OAuth, and JWT/JWKS.
`SITE_URL` is the **frontend** origin (for example where Vite runs); without it,
`@convex-dev/auth` throws during email/password sign-up when building OTP
redirect URLs — the Convex client surfaces that as an unhelpful "Server Error".
Runtime/CLI-only values like `POSTGRES_URL`,
`INSTANCE_SECRET`, and `CONVEX_SELF_HOSTED_ADMIN_KEY` are not copied into
Convex function environment variables.

Start the local Convex deployment:

```bash
bun run dev
```

Seed the RBAC catalog on a fresh database:

```bash
bun run seed:rbac
```

## Auth foundation environment

This auth slice expects these environment variables to be set on the Convex deployment:

- `SITE_URL` (your web app URL, e.g. `http://127.0.0.1:3000` in local dev — required by `@convex-dev/auth` for OTP/magic-link URLs)
- `CONVEX_SITE_URL` (Convex **site** HTTP origin, e.g. `http://127.0.0.1:3211` — JWT issuer / JWKS; must match `convex/auth.config.ts`)
- `AWS_SES_REGION`
- `AWS_SES_ACCESS_KEY_ID`
- `AWS_SES_SECRET_ACCESS_KEY`
- `AWS_SES_FROM_EMAIL`
- `AUTH_GOOGLE_ID`
- `AUTH_GOOGLE_SECRET`
- `JWT_PRIVATE_KEY`
- `JWKS`
- `NAAB_PUBLIC_APP_URL`
- `NOTION_BUG_REPORTS_TOKEN`
- `NOTION_BUG_REPORTS_DATABASE_ID`

`CONVEX_SITE_URL`, `SITE_URL`, and frontend `VITE_*` URLs live in `.env` for the
self-hosted setup; **`SITE_URL` and `CONVEX_SITE_URL` must be applied to the
deployment** (`bun run env:sync`) so Convex functions — not only the CLI —
see them.

For the Docker self-hosted setup, use `CONVEX_SELF_HOSTED_URL` and
`CONVEX_SELF_HOSTED_ADMIN_KEY` instead of `CONVEX_DEPLOYMENT`.

Generate auth signing keys with:

```bash
bun run auth:keys
```

Then copy the output into Convex deployment env vars:

```bash
bunx convex env set JWT_PRIVATE_KEY "..."
bunx convex env set JWKS '...'
```

Reuse the AWS SES values from the legacy `naab-be` backend **for email only**
(S3/object storage is not used here - files live in Convex `_storage`):

```bash
bunx convex env set AWS_SES_REGION "..."
bunx convex env set AWS_SES_ACCESS_KEY_ID "..."
bunx convex env set AWS_SES_SECRET_ACCESS_KEY "..."
bunx convex env set AWS_SES_FROM_EMAIL "..."
```

Set the Google OAuth credentials used by the `google` provider:

```bash
bunx convex env set AUTH_GOOGLE_ID "..."
bunx convex env set AUTH_GOOGLE_SECRET "..."
```

Set the Notion bug report sync credentials used by session replay bug reports.
Status, priority, and environment values sent to Notion are fixed in code (`Backlog`, `P2 (Medium)`, `Test`). Sync runs only when **all three** variables below are set.

```bash
bunx convex env set NAAB_PUBLIC_APP_URL "https://<frontend-domain>"
bunx convex env set NOTION_BUG_REPORTS_TOKEN "..."
bunx convex env set NOTION_BUG_REPORTS_DATABASE_ID "78fc078e85cd821d82df816beb81d1d9"
```

Keep `NOTION_BUG_REPORTS_TOKEN` server-side only. Do not add it to frontend
`VITE_*` variables.

## Verification steps

1. Run `bun run test`
2. Run `bunx convex codegen`
3. Seed the RBAC catalog with `bun run seed:rbac`
4. Ensure `bun run dev` starts cleanly
5. After `bun run selfhost:up`, confirm `GET http://127.0.0.1:3210/version` and
   `GET http://127.0.0.1:3211/version` return **200**, and that auth routes stay
   mounted through `convex/http.ts`
6. Later, when the frontend is wired, verify:
   - sign up sends a verification code email
   - verification activates the account
   - sign in creates an authenticated Convex session
   - `users.getCurrentUser` returns the signed-in user
   - `clinicMembers.getContext` returns the active role and resolved permissions for a clinic member

## Authorization model

Authorization is enforced inside Convex functions, not by middleware. Public
queries and mutations should use the custom builders in `convex/functions.ts`:

- `authedQuery` / `authedMutation` require an authenticated user and inject
  `userId` plus `currentUser` into `ctx`
- `clinicQuery` / `clinicMutation` require an explicit `clinicId`, re-check
  `clinicMembers`, and inject the resolved member context into `ctx`

The RBAC data model is database-backed:

- `roles` stores system roles (`clinicId = null`) and clinic-local custom roles
- `permissions` stores the seeded `resource:action` catalog
- `rolePermissions` maps roles to baseline permissions
- `memberPermissionOverrides` applies per-member grants or revokes on top of the
  baseline
- `clinicMembers` links users to clinics and roles
- `dentists` links a clinic member to dentist-specific metadata used for visit
  scoping

Permission resolution lives in `convex/model/authz/permissions.ts`:

1. Load the active clinic membership
2. Resolve the member role
3. Owners get the wildcard permission `*`
4. Non-owners load role permissions from `rolePermissions`
5. Member overrides add grants and remove revokes

Visit scoping is centralized in `convex/model/authz/dentist.ts`:

- `other_visits:read` => full clinic visit access
- `my_visits:read` + linked dentist profile => own visits only
- otherwise => no visit access

## Error model

All server-side errors that must be surfaced to the client go through
`AppError` in `convex/lib/errors.ts`. `AppError` extends Convex's
`ConvexError`, which is the only error class whose `data` payload survives
to the client in production. Plain `throw new Error(...)` messages are
redacted to `"Server Error"` in prod and must be avoided for user-facing
failures.

The wire format is intentionally minimal: **only a code is sent**. No
human-readable messages, no debug details. The frontend owns the mapping
from code -> localized copy in its i18n catalog.

### Error code catalog (`@naab/shared/errors`)

The catalog lives once in `packages/shared/src/errors.ts` and is imported by
both apps through `@naab/shared/errors`.

- The BE's `convex/lib/errors.ts` re-exports `ERROR_CODES` + `ErrorCode`
  from `@naab/shared/errors` and adds the Convex-specific `AppError` class and
  `isAppError` / `isAppErrorWithCode` guards on top.
- The FE imports via `@naab/shared/errors`:
  `import { ERROR_CODES } from '@naab/shared/errors'`.

### Code catalog

Grouped here for reading convenience; match the entries in
`packages/shared/src/errors.ts`.

- **Auth** — `UNAUTHENTICATED`, `INVALID_CREDENTIALS`, `INVALID_VERIFICATION_CODE`, `INVALID_AUTH_FLOW`, `EMAIL_REQUIRED`, `FIRST_NAME_REQUIRED`, `LAST_NAME_REQUIRED`, `PASSWORD_REQUIRED`, `PASSWORD_TOO_SHORT`, `NEW_PASSWORD_REQUIRED`, `EMAIL_NOT_VERIFIED`
- **OAuth** — `GOOGLE_ID_TOKEN_REQUIRED`, `GOOGLE_OAUTH_NOT_CONFIGURED`, `GOOGLE_CERTS_UNAVAILABLE`, `INVALID_GOOGLE_CREDENTIAL`
- **Email (SES)** — `SES_NOT_CONFIGURED`
- **Authorization / RBAC** — `INSUFFICIENT_PERMISSIONS`, `NOT_A_CLINIC_MEMBER`, `UNKNOWN_PERMISSION`, `OWNER_ROLE_LOCKED`, `OWNER_MEMBERSHIP_LOCKED`, `SYSTEM_ROLE_LOCKED`, `CANNOT_INVITE_AS_OWNER`, `CANNOT_INVITE_SELF`
- **Not found** — `CLINIC_NOT_FOUND`, `CLINIC_MEMBER_NOT_FOUND`, `ROLE_NOT_FOUND`, `PERMISSION_NOT_FOUND`, `NOTIFICATION_NOT_FOUND`, `USER_NOT_FOUND`, `INVITATION_NOT_FOUND`
- **Conflict / state** — `CLINIC_SLUG_TAKEN`, `ROLE_NAME_TAKEN`, `ROLE_ASSIGNED_TO_MEMBERS`, `SUBSCRIPTION_TRIAL_ALREADY_USED`, `ALREADY_A_CLINIC_MEMBER`, `ALREADY_INVITED_TO_CLINIC`, `INVITATION_NOT_PENDING`
- **Validation** — `ROLE_NAME_LENGTH_INVALID`, `ROLE_DESCRIPTION_TOO_LONG`, `ROLE_DOES_NOT_BELONG_TO_CLINIC`, `INVALID_PAYMENT_AMOUNT`
- **Server** — `INTERNAL` (unexpected failures; prefer a specific code when the fix is actionable)

### Throwing errors

```ts
import { AppError, ERROR_CODES } from './lib/errors';

throw new AppError(ERROR_CODES.UNAUTHENTICATED);
throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
throw new AppError(ERROR_CODES.ROLE_NOT_FOUND);
throw new AppError(ERROR_CODES.CLINIC_SLUG_TAKEN);
throw new AppError(ERROR_CODES.ROLE_NAME_LENGTH_INVALID);
```

If the frontend needs to distinguish a new failure mode, add a new code
instead of piggy-backing on an existing one. A plain `throw new Error(...)`
is reserved for genuinely unexpected runtime failures whose message should
be redacted by Convex in production.

### Handling errors on the client

```ts
import { ConvexError } from 'convex/values';
import { ERROR_CODES, isKnownErrorCode } from '@naab/shared/errors';

function readErrorCode(error: unknown) {
  if (!(error instanceof ConvexError)) return null;
  const code = (error.data as { code?: unknown } | null)?.code;
  return isKnownErrorCode(code) ? code : null;
}

try {
  await mutate(...);
} catch (error) {
  switch (readErrorCode(error)) {
    case ERROR_CODES.UNAUTHENTICATED:
      return redirectToSignIn();
    case ERROR_CODES.INSUFFICIENT_PERMISSIONS:
    case ERROR_CODES.NOT_A_CLINIC_MEMBER:
      return toast(t('errors.forbidden'));
    case ERROR_CODES.ROLE_NAME_LENGTH_INVALID:
      return showFieldError('name', t('errors.role_name_length_invalid'));
    default:
      return toast(t('errors.generic'));
  }
}
```

On the server, prefer the shape-based guards exported from
`convex/lib/errors.ts` — `isAppError(e)` and `isAppErrorWithCode(e, code)` —
since they also work when the error was reconstructed on the client side.

### Authorization checks inside handlers

Permission checks are inlined at the start of each clinic handler with
`requireClinicPermission(ctx, PERMISSIONS.X)` from `convex/functions.ts`.
This replaces the previous `withPermission(...)` wrapper so that `args`
keeps its concrete validator-derived type inside the handler body.
