# Google FedCM Auth Reimplementation Design

**Date:** 2026-04-06
**Status:** Approved design
**Scope:** Frontend-only changes in `naab-fe`

## Goal

Restore the previous browser-native Google authentication flow on the auth pages using FedCM-style Google credential handling instead of the current popup/redirect-based Google social login flow.

## Decision Summary

- Restore the previous Google FedCM flow on both `sign-in` and `sign-up`.
- Keep Facebook on its current redirect-based social login path.
- Reuse the existing backend Google ID token verification support already present in Better Auth.
- Preserve newer frontend auth improvements that are unrelated to the popup flow.

## Current State

The current Google login path calls `authClient.signIn.social()` with `callbackURL` and `errorCallbackURL`, which sends the user through the redirect-based OAuth flow. The frontend also still contains backend/client support for Google ID token verification, but the auth pages no longer use the FedCM-style Google credential flow that previously worked.

## Chosen Approach

Restore the prior Google FedCM pattern, but do it selectively:

- Reintroduce `GoogleOAuthProvider` around the auth layout.
- Render Google-auth-backed controls on the visible Google buttons in `sign-in` and `sign-up`.
- Pass the returned Google credential into Better Auth via `idToken`.
- Keep the current Facebook redirect flow unchanged.
- Keep current session refresh and navigation behavior where it is already better than the older implementation.

This is the smallest path back to the browser-integrated Google experience while avoiding regression in later auth improvements.

## Architecture

### Auth layout boundary

`src/components/pages/_auth/auth-layout.tsx` will wrap the auth layout content in `GoogleOAuthProvider` again. The provider will use the existing frontend env key `VITE_GOOGLE_OAUTH_CLIENT_ID`, which is already validated by `src/config/env.ts`.

This keeps Google credential initialization scoped to the auth surface and avoids changing unrelated app routes.

### Google button integration

`src/components/pages/_auth/sign-in/form-content.tsx` and `src/components/pages/_auth/sign-up/form-content.tsx` will restore the Google-backed UI bridge using `GoogleLogin` from `@react-oauth/google`.

The visible button will remain the project-styled button. The actual Google credential trigger will be rendered in an invisible overlay layer inside the same button area, matching the later FedCM fix rather than the earlier hidden-ref click approach. This keeps the current visual design while letting Google handle the browser-native interaction.

### Google auth submission

`src/hooks/pages/_auth/sign-in.ts` and `src/hooks/pages/_auth/sign-up.ts` will restore `onGoogleLogin` so it accepts a Google `CredentialResponse`, validates that a credential token exists, and submits it through:

`authClient.signIn.social({ provider: 'google', idToken: { token } })`

This uses the backend's existing Google ID token verification support instead of redirect URLs.

## File-Level Design

### `src/components/pages/_auth/auth-layout.tsx`

- Add `GoogleOAuthProvider` back.
- Use `appEnv.VITE_GOOGLE_OAUTH_CLIENT_ID`.
- Keep the current page visuals and `QuickActions` structure unchanged.

### `src/components/pages/_auth/sign-in/form-content.tsx`

- Add `GoogleLogin`.
- Restore locale-aware Google rendering through `getGoogleLocale(i18n.language)`.
- Keep the current visible button styling.
- Place the Google-controlled interactive layer over the custom button while loading is false.
- Route Google success into `props.signIn.onGoogleLogin`.

### `src/components/pages/_auth/sign-up/form-content.tsx`

- Mirror the `sign-in` Google integration pattern.
- Preserve the current sign-up form structure and styling.
- Route Google success into `props.signUp.onGoogleLogin`.

### `src/hooks/pages/_auth/sign-in.ts`

- Change `onGoogleLogin` from redirect-based Google auth back to credential-based Google auth.
- Accept `CredentialResponse` from `@react-oauth/google`.
- Throw a handled error when Google returns no credential.
- Keep the current invitation storage behavior if `invitationId` exists.
- Keep the current success navigation behavior:
  - invitation flow goes to `'/accept-invitation/$invitationId'`
  - normal flow goes to `'/select-clinic'`
- Keep `syncFreshAuthSession(queryClient)` and the newer email submit guard logic.

### `src/hooks/pages/_auth/sign-up.ts`

- Change `onGoogleLogin` from redirect-based Google auth back to credential-based Google auth.
- Accept `CredentialResponse`.
- Throw a handled error when the credential is missing.
- Keep the current invitation handling and success navigation logic.
- On successful Google auth, clear the cached session query with `queryClient.removeQueries({ queryKey: api.auth.keys.getSession })` before navigation, matching the current sign-up success pattern.

### `src/lib/auth-client.ts`

- No structural change expected.
- Keep `oneTapClient({ clientId: appEnv.VITE_GOOGLE_OAUTH_CLIENT_ID })` as-is.

### `src/utils/common/google-locale.ts`

- Reuse as-is for locale mapping.

## Data Flow

### Sign-in

1. User clicks the visible Google button on `sign-in`.
2. The overlaid `GoogleLogin` control triggers the browser-native Google chooser/FedCM flow.
3. Google returns a credential response to the frontend.
4. The sign-in hook sends the credential token to Better Auth using `idToken`.
5. Better Auth verifies the token and creates or resumes the user session.
6. The frontend refreshes or clears local auth session state as needed.
7. The user is routed to clinic selection or invitation acceptance.

### Sign-up

1. User clicks the visible Google button on `sign-up`.
2. The browser-native Google chooser/FedCM flow returns a credential.
3. The sign-up hook sends the token to Better Auth using `idToken`.
4. Better Auth links or creates the social account and establishes a session.
5. The frontend clears the cached auth session query.
6. The frontend routes to clinic selection or invitation acceptance.

## Error Handling

- Missing Google credential token will be treated as a handled client error.
- Better Auth social sign-in errors will continue to go through `handleApiError`.
- Loading state will be reset on failures.
- Existing email/password auth logic will remain untouched.
- Existing OAuth query-param error handling on the auth pages will remain in place for Facebook and any other redirect-driven cases.

## Compatibility Notes

- This design intentionally restores Google only. Facebook remains redirect-based.
- The older popup callback files do not need to be reused for Google.
- The current `oauth-callback` route may remain if it is still needed by Facebook or other redirect-driven providers.
- The current invitation restoration logic in `sign-in` can remain even if Google no longer requires redirect recovery, because it is harmless and may still support redirect-based flows.

## Risks

### Browser support differences

FedCM behavior can vary by browser version and browser settings. The implementation should be validated in the browser(s) used by the team, especially Chromium-based browsers where the old flow previously worked.

### UI interaction layer

The invisible Google overlay must remain clickable and aligned with the visible button. The later FedCM implementation already solved this more reliably than the earlier hidden-ref click approach, so that pattern should be reused.

### Session freshness after social login

The current sign-in flow uses `syncFreshAuthSession(queryClient)` for email login. Google login should preserve the newer session-handling behavior where it improves correctness.

## Out of Scope

- Backend auth changes
- Facebook auth changes
- Removal of redirect-based OAuth infrastructure that may still be used elsewhere
- Broader auth refactors unrelated to restoring FedCM-style Google login

## Verification Plan

### Static verification

- Run `bun run lint`
- Run `bun run tsc`
- Run `bun run build`

### Manual verification

- Verify Google sign-in from `'/sign-in'`
- Verify Google sign-up from `'/sign-up'`
- Verify invitation-based Google auth still lands on invitation acceptance
- Verify Facebook login still uses the redirect flow
- Verify auth pages still render correctly in Arabic and English

## Implementation Notes

- Prefer restoring the later FedCM button-overlay fix from `f5f83459` rather than the earlier hidden-ref click approach from `6b4e3cd1`.
- Prefer restoring the FedCM Google handler behavior from the earlier commits while keeping later improvements such as:
  - `syncFreshAuthSession(queryClient)` where already adopted
  - current env key naming
  - current layout styling and unrelated auth UX improvements
- Do not revert unrelated auth work just to match the historical snapshot.
