# Frontend Deployment Verification

Run this checklist for `dev` before merging to `main`, then repeat for production.

## Dev

- Amplify branch `dev` auto-builds after a push.
- `https://dev.naab-app.com` loads the SPA.
- Refreshing a nested TanStack Router URL serves `index.html`.
- Built app points to `https://convix.dev.naab-app.com`.
- Sign up, sign in, Google OAuth, and email verification work.
- Authenticated pages can read Convex data.
- File upload UI uses Convex `_storage` successfully.
- Browser console has no missing environment variable errors.

## Production

- Merging `dev` into `main` starts the Amplify `main` build.
- `https://naab-app.com` and `https://www.naab-app.com` load the SPA.
- Built app points to `https://convix.naab-app.com`.
- The same auth, data, storage, and routing checks pass on production.
