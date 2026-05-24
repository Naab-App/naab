import { useCallback, useMemo, useRef, useState } from 'react';
import {
  clearConvexAuthSession,
  waitForAuthenticatedConvexAuthSession
} from '@/lib/convex/auth-session';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { handleError } from '@/lib/errors';
import {
  type SignUpFormSchema,
  createSignUpFormSchema
} from '@/schemas/pages/_auth/sign-up';
import { zodResolver } from '@hookform/resolvers/zod';
import type { CredentialResponse } from '@react-oauth/google';
import { useRouter, useSearch } from '@tanstack/react-router';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-up';
import { useAuthOAuthError } from '@/hooks/pages/_auth/auth-oauth-error';
import { useGoogleLoginErrorHandler } from '@/hooks/pages/_auth/google-login-error-handler';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex/convex-setup-entry';

export type SignUpHook = ReturnType<typeof useSignUp>;

export function useSignUp() {
  const { t } = useTranslation();
  const router = useRouter();
  const { signIn, signOut } = authHooks.useAuthActions();
  const { error: oauthError, error_description: oauthErrorDescription } =
    useSearch({ from: '/_auth/sign-up' });
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const emailSubmitInFlightRef = useRef(false);

  useAuthOAuthError({
    error: oauthError,
    errorDescription: oauthErrorDescription,
    resetTo: '/sign-up'
  });

  const formSchema = useMemo(() => createSignUpFormSchema(t), [t]);

  const form = useAppForm<SignUpFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  async function navigateToVerificationOtp(email: string) {
    clearConvexAuthSession();
    await router.navigate({
      to: '/verify-otp',
      search: {
        email,
        type: 'email-verification'
      },
      replace: true
    });
  }

  async function clearUnexpectedSignupSession() {
    try {
      await signOut();
    } catch {
      void 0;
    } finally {
      clearConvexAuthSession();
    }
  }

  const onSubmit = form.handleSubmit(async (values) => {
    if (emailSubmitInFlightRef.current) {
      return;
    }

    emailSubmitInFlightRef.current = true;
    setIsEmailLoading(true);

    try {
      const result = await signIn('password', {
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
        flow: 'signUp'
      });
      if (result.signingIn) {
        await clearUnexpectedSignupSession();
      }

      await navigateToVerificationOtp(values.email);
    } catch (error) {
      handleError(error, { form });
      setIsEmailLoading(false);
    } finally {
      emailSubmitInFlightRef.current = false;
    }
  });

  const onGoogleLogin = useCallback(
    async (credentialResponse: CredentialResponse) => {
      setIsGoogleLoading(true);
      try {
        if (!credentialResponse.credential) {
          throw new Error('Google credential missing');
        }

        const result = await signIn('google', {
          idToken: credentialResponse.credential
        });

        if (!result.signingIn) {
          throw new Error('Google sign-in did not complete');
        }

        const session = await waitForAuthenticatedConvexAuthSession();
        if (!session.isAuthenticated) {
          throw new Error('Google sign-in did not complete');
        }

        const target = await resolveConvexSetupEntryPath();
        router.navigate({
          to: target,
          replace: true
        });
      } catch (error) {
        handleError(error);
        setIsGoogleLoading(false);
      }
    },
    [router, signIn]
  );

  const onGoogleLoginError = useGoogleLoginErrorHandler({
    setIsGoogleLoading
  });

  const isLoading = isEmailLoading || isGoogleLoading;

  return {
    form,
    onSubmit,
    onGoogleLogin,
    onGoogleLoginError,
    isEmailLoading,
    isGoogleLoading,
    isLoading
  };
}
