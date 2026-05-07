# Amplify Environment Configuration

Amplify should be connected to GitHub with branch auto-deploy enabled for `dev` and `main`.

## Branch Domains

| Branch | Amplify domain |
| --- | --- |
| `dev` | `https://dev.naab-app.com` |
| `main` | `https://console.naab-app.com` |

Backend Convex origins are managed by the backend Terraform stack:

| Branch | `VITE_CONVEX_URL` | `VITE_CONVEX_SITE_URL` |
| --- | --- | --- |
| `dev` | `https://convix.dev.naab-app.com` | `https://convix-web.dev.naab-app.com` |
| `main` | `https://convix.naab-app.com` | `https://convix-web.naab-app.com` |

(Env keys stay `VITE_CONVEX_*` because the Convex client expects those names; only the DNS hostnames use **Convix** branding.)

## Branch Environment Variables

Set these per branch in Amplify. Values are build-time inputs for the Vite bundle.

- `VITE_CONVEX_URL`
- `VITE_CONVEX_SITE_URL`
- `VITE_GOOGLE_OAUTH_CLIENT_ID`
- `VITE_ENABLE_GOOGLE_OAUTH`
- `VITE_WHATSAPP_NUMBER`
- `VITE_SENTRY_DSN`
- `VITE_SENTRY_ENVIRONMENT`
- `VITE_DISABLE_BACKGROUND_WARMUP`

Do not store backend-only values or Convex admin keys in Amplify.

## Google OAuth (required for “Continue with Google”)

The browser shows **`The given origin is not allowed for the given client ID`** when the **Authorized JavaScript origins** for your Web client do not include the exact SPA origin (scheme + host + port, no path).

1. Open [Google Cloud Console](https://console.cloud.google.com/) → **APIs & services** → **Credentials**.
2. Edit the **OAuth 2.0 Client ID** whose ID matches `VITE_GOOGLE_OAUTH_CLIENT_ID` (same value as in Amplify / `naab-fe`).
3. Under **Authorized JavaScript origins**, add (no trailing slash):

   | Environment | Origin |
   | --- | --- |
   | Production | `https://console.naab-app.com` |
   | Dev | `https://dev.naab-app.com` |
   | Local Vite (default) | `http://localhost:5173` |

   Add other ports if your dev server uses them (e.g. `http://localhost:3000`).

4. Save and wait a minute for Google’s cache to refresh; hard-refresh the app and try again.

5. **Backend:** Convex must verify tokens with the **same** client ID. The deploy pipeline sets `GOOGLE_CLIENT_ID` / `AUTH_GOOGLE_ID` from GitHub secrets (`bun run env:sync`). That value must match `VITE_GOOGLE_OAUTH_CLIENT_ID` character-for-character.

If origins are correct but `auth:signIn` still returns a server error, re-run the backend deploy that syncs Convex env or run `env:sync` with matching Google client IDs.

## SPA Rewrite

Configure this Amplify custom rule so TanStack Router routes resolve to the app shell:

| Source | Target | Type |
| --- | --- | --- |
| `/<*>` | `/index.html` | `404 (Rewrite)` |

The `Configure Amplify` GitHub Actions workflow can apply this app-level rule with AWS CLI.

## Dev / console subdomain does not resolve (NXDOMAIN / no A or CNAME)

Symptoms: `nslookup dev.naab-app.com` returns no address; browser cannot reach the SPA.

Cause: (1) **Amplify** custom domain only listed `console` → `main`; **`dev` was missing**, so there was no valid `dev` → CloudFront mapping in Amplify. (2) **Route 53** had an old **A/ALIAS** for `dev.naab-app.com` pointing at a **different** CloudFront distribution (`d3kx…`) than the one Amplify uses for branch domains (`d3n63921md5viy…`), so public DNS returned **no usable answer** (NODATA) even though a record existed.

Fix (automated): In the **naab-fe** repo, run GitHub Actions **Configure Amplify** for `dev` (and `prod` if needed). The workflow will call `bun scripts/sync-amplify-route53.mjs`, which reads `get-domain-association` and **UPSERT**s the required records into the `naab-app.com` hosted zone.

Requirements: IAM (OIDC role used by that workflow) must allow `route53:ChangeResourceRecordSets` and `route53:ListHostedZonesByName` on that zone — same as in backend `frontend_github_deploy` OIDC policies.

Fix (manual): AWS Console → **Amplify** → your app → **Domain management** → follow DNS instructions, or paste records into Route 53 **Hosted zones** → `naab-app.com`.

Verify:

```bash
nslookup -type=CNAME dev.naab-app.com
nslookup -type=CNAME console.naab-app.com
```

## Required GitHub Environment Secrets

Create `dev` and `prod` GitHub Environments in the frontend repository.

- `AWS_ROLE_TO_ASSUME`: role with Amplify update permissions.
- `AMPLIFY_APP_ID`
- `VITE_GOOGLE_OAUTH_CLIENT_ID`
- `VITE_WHATSAPP_NUMBER`
- `VITE_SENTRY_DSN` if used.

Optional environment variables:

- `VITE_ENABLE_GOOGLE_OAUTH` defaults to `true` in the workflow.
- `VITE_DISABLE_BACKGROUND_WARMUP` defaults to `false` in the workflow.
