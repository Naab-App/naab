# Google FedCM Auth Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore the browser-native Google FedCM login flow on `sign-in` and `sign-up` while keeping Facebook on the existing redirect path and preserving newer frontend auth improvements.

**Architecture:** Re-enable Google client context at the auth layout boundary, restore the FedCM-backed `GoogleLogin` bridge inside the visible Google buttons on both auth forms, and change the Google handlers in the auth hooks back to credential-token submission through Better Auth. Keep the newer layout styling, session refresh behavior, invitation flow, and redirect-based Facebook logic.

**Tech Stack:** React 19, TypeScript, TanStack Router, Better Auth, `@react-oauth/google`, Bun, ESLint, TypeScript compiler, Vite build

---

## File Structure

**Modify:**

- `src/components/pages/_auth/auth-layout.tsx` — wrap auth routes with `GoogleOAuthProvider` using the existing env key while preserving the current auth page visuals.
- `src/components/pages/_auth/sign-in/form-content.tsx` — restore the Google FedCM overlay bridge for the visible sign-in Google button.
- `src/components/pages/_auth/sign-up/form-content.tsx` — restore the Google FedCM overlay bridge for the visible sign-up Google button.
- `src/hooks/pages/_auth/sign-in.ts` — change Google login from redirect-based OAuth to credential-based `idToken` submission while keeping `syncFreshAuthSession(queryClient)`.
- `src/hooks/pages/_auth/sign-up.ts` — change Google login from redirect-based OAuth to credential-based `idToken` submission while keeping current invitation and session cache cleanup behavior.

**Reuse as-is:**

- `src/lib/auth-client.ts` — keep `oneTapClient({ clientId: appEnv.VITE_GOOGLE_OAUTH_CLIENT_ID })`.
- `src/utils/common/google-locale.ts` — keep locale mapping for Google button rendering.

**Verification commands:**

- `bun run tsc`
- `bun run lint`
- `bun run build`

---

### Task 1: Restore Google Client Context In Auth Layout

**Files:**

- Modify: `src/components/pages/_auth/auth-layout.tsx`
- Verify: `bun run tsc`

- [ ] **Step 1: Update the auth layout imports and wrapper**

Replace the top of the file so the auth layout can provide Google client context again:

```tsx
import { useRef } from 'react';
import { appEnv } from '@/config/env';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Outlet } from '@tanstack/react-router';
import { QuickActions } from '@/components/common/quick-actions/quick-actions';
import { useAuthLayout } from '@/hooks/pages/_auth/auth-layout';
```

Wrap the existing `<main />` tree with:

```tsx
<GoogleOAuthProvider clientId={appEnv.VITE_GOOGLE_OAUTH_CLIENT_ID}>
  <main
    ref={containerRef}
    onMouseMove={handleMouseMove}
    className="relative flex justify-center items-center min-h-dvh bg-background-base overflow-hidden group"
  >
    <QuickActions
      showSignOut={authLayout.shouldShowSignOut}
      onSignOut={authLayout.handleSignOut}
      isSigningOut={authLayout.isLoggingOut}
    />
    <div className="relative z-10 w-full flex justify-center">
      <Outlet />
    </div>
  </main>
</GoogleOAuthProvider>
```

- [ ] **Step 2: Run the compiler to verify the provider wiring is valid**

Run: `bun run tsc`

Expected: TypeScript completes successfully with no new errors from `auth-layout.tsx`.

- [ ] **Step 3: Commit**

```bash
git add src/components/pages/_auth/auth-layout.tsx
git commit -m "feat: restore google provider on auth layout"
```

---

### Task 2: Restore FedCM Google Button Bridge On Sign-In

**Files:**

- Modify: `src/components/pages/_auth/sign-in/form-content.tsx`
- Verify: `bun run tsc`

- [ ] **Step 1: Restore Google FedCM imports**

Update the imports to add the Google UI bridge and locale helper:

```tsx
import type { SignInFormSchema } from '@/schemas/pages/_auth/sign-in';
import { GoogleLogin } from '@react-oauth/google';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { GoogleIcon } from '@/assets/pages/_auth/sign-in';
import { Form } from '@/components/common/form-wrapper';
import { PasswordInput } from '@/components/common/password-input/password-input';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import type { SignInHook } from '@/hooks/pages/_auth/sign-in';
import { cn } from '@/utils/common/cn';
import { getGoogleLocale } from '@/utils/common/google-locale';
```

- [ ] **Step 2: Replace the current Google button block with the overlay-based FedCM bridge**

Replace the current Google button section with:

```tsx
const { t, i18n } = useTranslation();
```

and:

```tsx
<div className="relative w-full group">
  <Button
    type="button"
    variant="outline"
    size="lgTall"
    prefixIcon={
      <GoogleIcon
        size={20}
        aria-label={t('signIn.formContent.googleLogoAlt')}
      />
    }
    className="w-full text-[14px]"
    weight="medium"
    disabled={isLoading}
    loading={props.signIn.isGoogleLoading}
  >
    {t('signIn.formContent.googleButton')}
  </Button>
  {!isLoading && (
    <div
      className="absolute inset-0 z-10 opacity-[0.01] overflow-hidden flex justify-center items-center [&>div]:w-full [&>div]:h-full"
      aria-hidden
    >
      <GoogleLogin
        onSuccess={props.signIn.onGoogleLogin}
        onError={() => console.error('Google login failed')}
        auto_select={false}
        use_fedcm_for_prompt
        use_fedcm_for_button
        theme="outline"
        size="large"
        text="signin_with"
        shape="rectangular"
        width="400"
        locale={getGoogleLocale(i18n.language)}
      />
    </div>
  )}
</div>
```

- [ ] **Step 3: Run the compiler to verify the sign-in form renders with the Google bridge**

Run: `bun run tsc`

Expected: TypeScript completes successfully with no new errors from `sign-in/form-content.tsx`.

- [ ] **Step 4: Commit**

```bash
git add src/components/pages/_auth/sign-in/form-content.tsx
git commit -m "feat: restore fedcm google button on sign-in"
```

---

### Task 3: Restore FedCM Google Button Bridge On Sign-Up

**Files:**

- Modify: `src/components/pages/_auth/sign-up/form-content.tsx`
- Verify: `bun run tsc`

- [ ] **Step 1: Restore Google FedCM imports**

Update the imports to add:

```tsx
import type { SignUpFormSchema } from '@/schemas/pages/_auth/sign-up';
import { GoogleLogin } from '@react-oauth/google';
import { useTranslation } from 'react-i18next';
import { GoogleIcon } from '@/assets/pages/_auth/sign-in';
import { Form } from '@/components/common/form-wrapper';
import { PasswordInput } from '@/components/common/password-input/password-input';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import type { SignUpHook } from '@/hooks/pages/_auth/sign-up';
import { cn } from '@/utils/common/cn';
import { getGoogleLocale } from '@/utils/common/google-locale';
```

- [ ] **Step 2: Replace the current Google button block with the overlay-based FedCM bridge**

Update the translation hook:

```tsx
const { t, i18n } = useTranslation();
```

Replace the Google button block with:

```tsx
<div className="relative w-full group">
  <Button
    type="button"
    variant="outline"
    size="lgTall"
    prefixIcon={
      <GoogleIcon
        size={20}
        aria-label={t('signUp.formContent.googleLogoAlt')}
      />
    }
    className="w-full text-[14px]"
    weight="medium"
    disabled={isLoading}
    loading={props.signUp.isGoogleLoading}
  >
    {t('signUp.formContent.googleButton')}
  </Button>
  {!isLoading && (
    <div
      className="absolute inset-0 z-10 opacity-[0.01] overflow-hidden flex justify-center items-center [&>div]:w-full [&>div]:h-full"
      aria-hidden
    >
      <GoogleLogin
        onSuccess={props.signUp.onGoogleLogin}
        onError={() => console.error('Google login failed')}
        auto_select={false}
        use_fedcm_for_prompt
        use_fedcm_for_button
        theme="outline"
        size="large"
        text="signin_with"
        shape="rectangular"
        width="400"
        locale={getGoogleLocale(i18n.language)}
      />
    </div>
  )}
</div>
```

- [ ] **Step 3: Run the compiler to verify the sign-up form renders with the Google bridge**

Run: `bun run tsc`

Expected: TypeScript completes successfully with no new errors from `sign-up/form-content.tsx`.

- [ ] **Step 4: Commit**

```bash
git add src/components/pages/_auth/sign-up/form-content.tsx
git commit -m "feat: restore fedcm google button on sign-up"
```

---

### Task 4: Change Sign-In Google Auth Back To Credential Submission

**Files:**

- Modify: `src/hooks/pages/_auth/sign-in.ts`
- Verify: `bun run tsc`

- [ ] **Step 1: Restore the Google credential type import**

Add the type import near the existing schema imports:

```tsx
import type { CredentialResponse } from '@react-oauth/google';
```

- [ ] **Step 2: Replace the redirect-based `onGoogleLogin` with the FedCM token handler**

Replace the current Google login callback with:

```tsx
const onGoogleLogin = useCallback(
  async (credentialResponse: CredentialResponse) => {
    setIsGoogleLoading(true);
    try {
      if (invitationId) {
        sessionStorage.setItem('pendingInvitationId', invitationId);
      }
      if (!credentialResponse.credential) {
        throw new Error('Google credential missing');
      }
      const response = await authClient.signIn.social({
        provider: 'google',
        idToken: {
          token: credentialResponse.credential
        }
      });
      if (response?.error) {
        handleApiError(response.error);
        setIsGoogleLoading(false);

        return;
      }

      await syncFreshAuthSession(queryClient);

      if (invitationId) {
        router.navigate({
          to: '/accept-invitation/$invitationId',
          params: { invitationId },
          replace: true
        });
      } else {
        router.navigate({
          to: '/select-clinic',
          replace: true
        });
      }
    } catch (error) {
      handleApiError(error);
      setIsGoogleLoading(false);
    }
  },
  [invitationId, queryClient, router]
);
```

- [ ] **Step 3: Run the compiler to verify the sign-in hook is correctly typed**

Run: `bun run tsc`

Expected: TypeScript completes successfully with no new errors from `sign-in.ts`.

- [ ] **Step 4: Commit**

```bash
git add src/hooks/pages/_auth/sign-in.ts
git commit -m "feat: restore fedcm google sign-in handler"
```

---

### Task 5: Change Sign-Up Google Auth Back To Credential Submission

**Files:**

- Modify: `src/hooks/pages/_auth/sign-up.ts`
- Verify: `bun run tsc`

- [ ] **Step 1: Restore the Google credential type import**

Add:

```tsx
import type { CredentialResponse } from '@react-oauth/google';
```

- [ ] **Step 2: Replace the redirect-based `onGoogleLogin` with the FedCM token handler**

Replace the current Google login callback with:

```tsx
const onGoogleLogin = useCallback(
  async (credentialResponse: CredentialResponse) => {
    setIsGoogleLoading(true);
    try {
      if (invitationId) {
        sessionStorage.setItem('pendingInvitationId', invitationId);
      }
      if (!credentialResponse.credential) {
        throw new Error('Google credential missing');
      }
      const response = await authClient.signIn.social({
        provider: 'google',
        idToken: {
          token: credentialResponse.credential
        }
      });
      if (response?.error) {
        handleApiError(response.error);
        setIsGoogleLoading(false);

        return;
      }

      queryClient.removeQueries({ queryKey: api.auth.keys.getSession });

      if (invitationId) {
        router.navigate({
          to: '/accept-invitation/$invitationId',
          params: { invitationId },
          replace: true
        });
      } else {
        router.navigate({
          to: '/select-clinic',
          replace: true
        });
      }
    } catch (error) {
      handleApiError(error);
      setIsGoogleLoading(false);
    }
  },
  [invitationId, queryClient, router]
);
```

- [ ] **Step 3: Run the compiler to verify the sign-up hook is correctly typed**

Run: `bun run tsc`

Expected: TypeScript completes successfully with no new errors from `sign-up.ts`.

- [ ] **Step 4: Commit**

```bash
git add src/hooks/pages/_auth/sign-up.ts
git commit -m "feat: restore fedcm google sign-up handler"
```

---

### Task 6: Full Verification And Manual Auth Checks

**Files:**

- Verify: `src/components/pages/_auth/auth-layout.tsx`
- Verify: `src/components/pages/_auth/sign-in/form-content.tsx`
- Verify: `src/components/pages/_auth/sign-up/form-content.tsx`
- Verify: `src/hooks/pages/_auth/sign-in.ts`
- Verify: `src/hooks/pages/_auth/sign-up.ts`

- [ ] **Step 1: Run TypeScript on the final integrated change**

Run: `bun run tsc`

Expected: exit code `0`.

- [ ] **Step 2: Run ESLint on the final integrated change**

Run: `bun run lint`

Expected: exit code `0` with no new lint issues in the modified auth files.

- [ ] **Step 3: Run a production build**

Run: `bun run build`

Expected: exit code `0` and a successful Vite build.

- [ ] **Step 4: Manually verify Google auth behavior**

Open the app and verify:

```text
1. '/sign-in' shows the normal custom Google button.
2. Clicking the sign-in Google button triggers the browser-native Google chooser instead of redirecting to a popup callback flow.
3. Successful Google sign-in routes to '/select-clinic' for a normal user.
4. '/sign-up' shows the same FedCM-style Google experience.
5. Successful invitation-based Google auth routes to '/accept-invitation/$invitationId'.
6. Facebook login still follows the redirect-based flow.
7. Arabic and English auth pages still render the Google button correctly.
```

- [ ] **Step 5: Commit**

```bash
git add src/components/pages/_auth/auth-layout.tsx src/components/pages/_auth/sign-in/form-content.tsx src/components/pages/_auth/sign-up/form-content.tsx src/hooks/pages/_auth/sign-in.ts src/hooks/pages/_auth/sign-up.ts
git commit -m "feat: restore google fedcm auth flow"
```
