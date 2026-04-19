import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resetUnauthorizedRedirectState } from '@/api';
import { debugAuthFlow } from '@/lib/auth-debug';
import { waitForAuthenticatedConvexAuthSession } from '@/lib/convex/auth-session';
import { handleConvexError } from '@/lib/convex/errors';
import { setClientLogoutState } from '@/lib/logout';
import {
  type SignInFormSchema,
  createSignInFormSchema
} from '@/schemas/pages/_auth/sign-in';
import { useAuthActions } from '@convex-dev/auth/react';
import { useConvexAuth } from 'convex/react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { CredentialResponse } from '@react-oauth/google';
import { useRouter, useRouterState, useSearch } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-in';
import { useAuthOAuthError } from '@/hooks/pages/_auth/auth-oauth-error';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex-setup-entry';

export type SignInHook = ReturnType<typeof useSignIn>;

interface SignInLocationState {
  prefilledEmail?: string;
}

function readPrefilledEmailFromLocationState(state: unknown): string | null {
  if (!state || typeof state !== 'object') {
    return null;
  }

  const prefilledEmail = (state as SignInLocationState).prefilledEmail;
  if (typeof prefilledEmail !== 'string') {
    return null;
  }

  const trimmedEmail = prefilledEmail.trim();

  return trimmedEmail.length > 0 ? trimmedEmail : null;
}

export function useSignIn() {
  const { t } = useTranslation();
  const router = useRouter();
  const { signIn } = useAuthActions();
  const { isLoading: isAuthLoading, isAuthenticated } = useConvexAuth();
  const locationState = useRouterState({
    select: (state) => state.location.state
  });
  const { error: oauthError, error_description: oauthErrorDescription } =
    useSearch({ from: '/_auth/sign-in' });
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const emailSubmitInFlightRef = useRef(false);
  const prefilledEmailFromState = useMemo(
    () => readPrefilledEmailFromLocationState(locationState),
    [locationState]
  );

  useAuthOAuthError({
    error: oauthError,
    errorDescription: oauthErrorDescription,
    resetTo: '/sign-in'
  });

  useEffect(() => {
    if (isAuthLoading || isAuthenticated) {
      return;
    }

    debugAuthFlow('sign-in:mount-reset-logout-state');
    resetUnauthorizedRedirectState();
    setClientLogoutState(false);
  }, [isAuthLoading, isAuthenticated]);

  const formSchema = useMemo(() => createSignInFormSchema(t), [t]);

  const form = useForm<SignInFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (!prefilledEmailFromState) {
      return;
    }

    form.setValue('email', prefilledEmailFromState);
  }, [form, prefilledEmailFromState]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (emailSubmitInFlightRef.current) {
      return;
    }
    emailSubmitInFlightRef.current = true;
    setIsEmailLoading(true);
    try {
      const result = await signIn('password', {
        email: values.email,
        password: values.password,
        flow: 'signIn'
      });
      if (!result.signingIn) {
        router.navigate({
          to: '/verify-otp',
          search: {
            email: values.email,
            type: 'email-verification'
          },
          replace: true
        });

        return;
      }

      const session = await waitForAuthenticatedConvexAuthSession();
      if (!session.isAuthenticated) {
        throw new Error('Sign-in did not complete');
      }

      const target = await resolveConvexSetupEntryPath();
      router.navigate({
        to: target,
        replace: true
      });
    } catch (error) {
      handleConvexError(error, { form });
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
        handleConvexError(error);
        setIsGoogleLoading(false);
      }
    },
    [router, signIn]
  );

  const onGoogleLoginError = useCallback(() => {
    setIsGoogleLoading(false);
    toast.error(t('errors.oauth.default'));
  }, [t]);

  return {
    form,
    onSubmit,
    onGoogleLogin,
    onGoogleLoginError,
    isEmailLoading,
    isGoogleLoading,
    shouldAutoFocusPassword: Boolean(prefilledEmailFromState)
  };
}
