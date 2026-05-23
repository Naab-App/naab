import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearSignInFormDraft,
  readSignInFormDraft,
  setClientLogoutState,
  setSignInSubmitInProgress,
  stashSignInFormDraft
} from '@/lib/convex/auth-session';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { handleError } from '@/lib/errors';
import type { SignInFormSchema } from '@/schemas/pages/_auth/sign-in';
import { createSignInFormSchema } from '@/schemas/pages/_auth/sign-in';
import type { CredentialResponse } from '@react-oauth/google';
import { useRouter, useRouterState, useSearch } from '@tanstack/react-router';
import { useAuthOAuthError } from '@/hooks/pages/_auth/auth-oauth-error';
import { useGoogleLoginErrorHandler } from '@/hooks/pages/_auth/google-login-error-handler';
import { useAuthForm } from '@/hooks/pages/_auth/use-auth-form';
import { readPrefilledEmailFromLocationState } from '@/utils/core/auth/location-state';
import { navigateAfterAuthenticatedSignIn } from '@/utils/core/auth/navigate-after-auth';
import {
  clearSignInSubmitInProgressIfLeftSignIn,
  readInitialSignInFormValues
} from '@/utils/core/auth/sign-in-form';

export type SignInHook = ReturnType<typeof useSignIn>;

export function useSignIn() {
  const router = useRouter();
  const { signIn } = authHooks.useAuthActions();
  const { isLoading: isAuthLoading, isAuthenticated } =
    authHooks.useAuthState();
  const locationState = useRouterState({
    select: (state) => state.location.state
  });
  const { error: oauthError, error_description: oauthErrorDescription } =
    useSearch({ from: '/_auth/sign-in' });
  const persistedDraft = readSignInFormDraft();
  const [isEmailLoading, setIsEmailLoading] = useState(
    () => persistedDraft?.isEmailLoading ?? false
  );
  const [isGoogleLoading, setIsGoogleLoading] = useState(
    () => persistedDraft?.isGoogleLoading ?? false
  );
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

  const form = useAuthForm<SignInFormSchema>({
    createSchema: createSignInFormSchema,
    defaultValues: readInitialSignInFormValues()
  });

  useEffect(() => {
    const draft = readSignInFormDraft();
    if (!draft) {
      return;
    }

    form.reset({
      email: draft.email,
      password: draft.password
    });
    setIsEmailLoading(draft.isEmailLoading);
    setIsGoogleLoading(draft.isGoogleLoading);
  }, [form]);

  useEffect(() => {
    if (!prefilledEmailFromState || readSignInFormDraft()) {
      return;
    }

    form.setValue('email', prefilledEmailFromState);
  }, [form, prefilledEmailFromState]);

  const completeAuthenticatedSignIn = useCallback(
    async (incompleteMessage: string) => {
      await navigateAfterAuthenticatedSignIn({
        router,
        incompleteMessage
      });
      clearSignInSubmitInProgressIfLeftSignIn(router);
    },
    [router]
  );

  const onSubmit = form.handleSubmit(async (values) => {
    if (emailSubmitInFlightRef.current) {
      return;
    }

    emailSubmitInFlightRef.current = true;
    setIsEmailLoading(true);
    setSignInSubmitInProgress(true);
    stashSignInFormDraft({
      email: values.email,
      password: values.password,
      isEmailLoading: true,
      isGoogleLoading: false
    });

    try {
      const result = await signIn('password', {
        email: values.email,
        password: values.password,
        flow: 'signIn'
      });
      if (!result.signingIn) {
        await router.navigate({
          to: '/verify-otp',
          search: {
            email: values.email,
            type: 'email-verification'
          },
          replace: true
        });
        clearSignInSubmitInProgressIfLeftSignIn(router);

        return;
      }

      await completeAuthenticatedSignIn('Sign-in did not complete');
    } catch (error) {
      handleError(error, { form });
      setIsEmailLoading(false);
      setSignInSubmitInProgress(false);
      clearSignInFormDraft();
    } finally {
      emailSubmitInFlightRef.current = false;
    }
  });

  const onGoogleLogin = useCallback(
    async (credentialResponse: CredentialResponse) => {
      setIsGoogleLoading(true);
      setSignInSubmitInProgress(true);
      stashSignInFormDraft({
        email: form.getValues('email'),
        password: form.getValues('password'),
        isEmailLoading: false,
        isGoogleLoading: true
      });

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

        await completeAuthenticatedSignIn('Google sign-in did not complete');
      } catch (error) {
        handleError(error);
        setIsGoogleLoading(false);
        setSignInSubmitInProgress(false);
        clearSignInFormDraft();
      }
    },
    [completeAuthenticatedSignIn, form, signIn]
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
