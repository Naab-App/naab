---
name: Auth OTP Refactor
overview: Refactor the authentication flow to use URL query parameters exclusively for OTP/verification state instead of sessionStorage/cookies. This will fix the issue where users get stuck on the verify-otp page when trying to navigate away.
todos:
  - id: remove-session-storage
    content: Remove sessionStorage functions and twoFactorClient plugin from `src/lib/auth-client.ts`
    status: completed
  - id: update-sign-in-hook
    content: Update `src/hooks/pages/_auth/sign-in.ts` to handle 2FA manually via response check instead of plugin
    status: completed
  - id: update-verify-otp-hook
    content: Remove `clearTwoFactorEmail()` call from `src/hooks/pages/_auth/verify-otp.ts`
    status: completed
  - id: test-flows
    content: "Test all authentication flows: sign-up, sign-in with unverified email, sign-in with 2FA, navigation away from verify-otp"
    status: completed
  - id: todo-1769262241690-5axopa5hk
    content: Please take a look at all the code you've written, make sure it's working very well, and make sure it has no bugs or issues, if you found any bugs, please fix it.
    status: pending
  - id: todo-1769262246025-ih26t7g49
    content: Please take another a look at all the code you've written, make sure it's working very well, and make sure it has no bugs or issues, if you found any bugs, please fix it.
    status: pending
  - id: todo-1769262246378-kneqb8dvo
    content: Please take another a look at all the code you've written, make sure it's working very well, and make sure it has no bugs or issues, if you found any bugs, please fix it.
    status: pending
  - id: todo-1769262252295-w6wuiz9he
    content: Okay now please take another look making sure the code you've written follows the rules we have, and if you were asked about it you'll say it's perfect code, follow all the best coding principles, you're a senior engineer, and make sure you're using the best of our libraries and you understand everything very well.Make sure all the "bun run test" are passed, and do not stop until they are 100% passed.
    status: pending
isProject: false
---

# Authentication OTP Flow Refactor

## Problem Summary

Users get stuck on `/verify-otp` after sign-up because:

1. Two-factor email is stored in `sessionStorage` and persists across navigation
2. The `twoFactorClient` plugin uses this stored email for auto-redirects
3. State is split between URL params and sessionStorage causing confusion

## Solution

Move ALL OTP-related state to URL query parameters. Handle two-factor authentication manually instead of relying on the plugin's auto-redirect.

---

## Files to Modify

### 1. `src/lib/auth-client.ts` (Frontend)

**Current State:**

- Exports `setTwoFactorEmail`, `getTwoFactorEmail`, `clearTwoFactorEmail` using sessionStorage
- `twoFactorClient` plugin uses `getTwoFactorEmail()` in `onTwoFactorRedirect`

**Changes:**

- Remove all sessionStorage functions (`setTwoFactorEmail`, `getTwoFactorEmail`, `clearTwoFactorEmail`)
- Remove `TWO_FACTOR_EMAIL_KEY` constant
- Remove the `twoFactorClient` plugin configuration entirely (we'll handle 2FA manually)
- Keep only `emailOTPClient()` plugin
```typescript
export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  fetchOptions: {
    credentials: 'include'
  },
  plugins: [emailOTPClient()]
});
```


---

### 2. `src/hooks/pages/_auth/sign-in.ts` (Frontend)

**Current State:**

- Calls `setTwoFactorEmail(values.email)` before sign-in attempt (line 82)
- Handles `EMAIL_NOT_VERIFIED` error with redirect

**Changes:**

- Remove import of `setTwoFactorEmail`
- Remove the `setTwoFactorEmail(values.email)` call
- Add manual two-factor detection by checking sign-in response for `twoFactorRedirect: true`
- Redirect to `/verify-otp` with `type: 'two-factor'` and email in query params when 2FA is required
```typescript
const response = await authClient.signIn.email({
  email: values.email,
  password: values.password
});

if (response.data?.twoFactorRedirect) {
  router.navigate({
    to: '/verify-otp',
    search: { email: values.email, type: 'two-factor', invitationId },
    replace: true
  });
  return;
}
```


---

### 3. `src/hooks/pages/_auth/verify-otp.ts` (Frontend)

**Current State:**

- Imports and calls `clearTwoFactorEmail()` after successful 2FA verification (line 81)

**Changes:**

- Remove import of `clearTwoFactorEmail`
- Remove the `clearTwoFactorEmail()` call
- All state already comes from URL search params via `useSearch({ from: '/_auth/verify-otp' })`

---

### 4. `src/routes/_auth/verify-otp.tsx` (Frontend)

**Current State:**

- Redirects to `/sign-in` if `!search.email` in `beforeLoad`

**Changes:**

- Keep the existing guard (redirect if no email)
- Add additional check: if user navigates directly without valid context, redirect to sign-in
- This ensures users can't get "stuck" - they either have valid params or get redirected out

---

## Data Flow After Refactor

```
Sign-Up Flow:
1. User submits sign-up form
2. Account created, OTP sent
3. Redirect to /verify-otp?email=X&type=email-verification&invitationId=Y
4. User verifies OTP -> success -> /select-clinic

Sign-In Flow (Email Not Verified):
1. User submits sign-in form
2. Backend returns EMAIL_NOT_VERIFIED error
3. Redirect to /verify-otp?email=X&type=email-verification&invitationId=Y
4. User verifies OTP -> success -> /select-clinic

Sign-In Flow (Two-Factor Required):
1. User submits sign-in form
2. Response has twoFactorRedirect: true
3. Redirect to /verify-otp?email=X&type=two-factor&invitationId=Y
4. User verifies 2FA OTP -> success -> /select-clinic

Navigation Away:
- User at /verify-otp navigates to /sign-in
- No sessionStorage to cause issues
- User can sign in with different account without interference
```

---

## Verification

After changes:

1. Sign up with new email -> verify OTP -> should work
2. Navigate away from verify-otp -> should NOT redirect back
3. Sign in with unverified email -> verify OTP -> should work
4. Sign in with 2FA-enabled account -> verify OTP -> should work
5. Start verification, navigate to /sign-in, sign in with different account -> should work