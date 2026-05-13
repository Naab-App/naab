import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  setClientLogoutState,
  waitForAuthenticatedConvexAuthSession
} from '@/lib/convex/auth-session';
import { queryClient } from '@/lib/convex/client';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { handleConvexError } from '@/lib/errors';
import { warmRouteDataForPath } from '@/lib/routing/app-route-data-warmers';
import {
  warmAppShellData,
  warmSelectClinicRouteData
} from '@/lib/routing/app-shell-data-warmers';
import {
  runAfterCurrentRouteWarmupPriority,
  startCurrentRouteWarmup
} from '@/lib/routing/current-route-warmup-priority';
import {
  type SignInFormSchema,
  createSignInFormSchema
} from '@/schemas/pages/_auth/sign-in';
import { zodResolver } from '@hookform/resolvers/zod';
import type { CredentialResponse } from '@react-oauth/google';
import { useRouter, useRouterState, useSearch } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { getRouteType } from '@/constants/core/route-config';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-in';
import { useAuthOAuthError } from '@/hooks/pages/_auth/auth-oauth-error';
import { useGoogleLoginErrorHandler } from '@/hooks/pages/_auth/google-login-error-handler';
import {
  type ConvexSetupEntryPath,
  resolveConvexSetupEntryPath
} from '@/utils/core/convex-setup-entry';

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

async function warmSetupEntryRoute(
  target: ConvexSetupEntryPath | '/'
): Promise<void> {
  const routeType = getRouteType(target);

  if (target === '/select-clinic') {
    await warmSelectClinicRouteData(queryClient).catch(() => undefined);

    return;
  }

  if (routeType !== 'protected') {
    return;
  }

  const routeWarmup = startCurrentRouteWarmup(() =>
    warmRouteDataForPath(queryClient, target, {})
  );

  await Promise.all([
    routeWarmup,
    runAfterCurrentRouteWarmupPriority(() => warmAppShellData(queryClient))
  ]).catch(() => undefined);
}

export function useSignIn() {
  const { t } = useTranslation();
  const router = useRouter();
  const { signIn } = authHooks.useAuthActions();
  const { isLoading: isAuthLoading, isAuthenticated } =
    authHooks.useAuthState();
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
      await warmSetupEntryRoute(target);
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
        await warmSetupEntryRoute(target);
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

  const onGoogleLoginError = useGoogleLoginErrorHandler({
    setIsGoogleLoading
  });

  return {
    form,
    onSubmit,
    onGoogleLogin,
    onGoogleLoginError,
    isEmailLoading,
    isGoogleLoading,
    shouldAutoFocusPassword: !!prefilledEmailFromState
  };
}
