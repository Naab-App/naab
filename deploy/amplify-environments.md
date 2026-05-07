# Amplify Environment Configuration

Amplify should be connected to GitHub with branch auto-deploy enabled for `dev` and `main`.

## Branch Domains

| Branch | Amplify domain |
| --- | --- |
| `dev` | `https://dev.naab-app.com` |
| `main` | `https://naab-app.com`, `https://www.naab-app.com` |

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

## SPA Rewrite

Configure this Amplify custom rule so TanStack Router routes resolve to the app shell:

| Source | Target | Type |
| --- | --- | --- |
| `/<*>` | `/index.html` | `404 (Rewrite)` |

The `Configure Amplify` GitHub Actions workflow can apply this app-level rule with AWS CLI.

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
