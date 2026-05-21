import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearSignInFormDraft,
  readSignInFormDraft,
  setClientLogoutState,
  setSignInSubmitInProgress,
  stashSignInFormDraft,
  waitForAuthenticatedConvexAuthSession
} from '@/lib/convex/auth-session';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { handleError } from '@/lib/errors';
import {
  type SignInFormSchema,
  createSignInFormSchema
} from '@/schemas/pages/_auth/sign-in';
import { zodResolver } from '@hookform/resolvers/zod';
import type { CredentialResponse } from '@react-oauth/google';
import {
  type Router,
  useRouter,
  useRouterState,
  useSearch
} from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-in';
import { useAuthOAuthError } from '@/hooks/pages/_auth/auth-oauth-error';
import { useGoogleLoginErrorHandler } from '@/hooks/pages/_auth/google-login-error-handler';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex/convex-setup-entry';
import { normalizePathname } from '@/utils/core/pathname';

function clearSignInSubmitInProgressIfLeftSignIn(router: Router) {
  if (normalizePathname(router.state.location.pathname) !== '/sign-in') {
    setSignInSubmitInProgress(false);
    clearSignInFormDraft();
  }
}

function readInitialSignInFormValues(): SignInFormSchema {
  const draft = readSignInFormDraft();
  if (draft) {
    return { email: draft.email, password: draft.password };
  }

  return FORM_DEFAULT_VALUES;
}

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

  const formSchema = useMemo(() => createSignInFormSchema(t), [t]);

  const form = useForm<SignInFormSchema>({
    defaultValues: readInitialSignInFormValues(),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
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

      const session = await waitForAuthenticatedConvexAuthSession();
      if (!session.isAuthenticated) {
        throw new Error('Sign-in did not complete');
      }

      const target = await resolveConvexSetupEntryPath();
      await router.navigate({
        to: target,
        replace: true
      });
      clearSignInSubmitInProgressIfLeftSignIn(router);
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

        const session = await waitForAuthenticatedConvexAuthSession();
        if (!session.isAuthenticated) {
          throw new Error('Google sign-in did not complete');
        }

        const target = await resolveConvexSetupEntryPath();
        await router.navigate({
          to: target,
          replace: true
        });
        clearSignInSubmitInProgressIfLeftSignIn(router);
      } catch (error) {
        handleError(error);
        setIsGoogleLoading(false);
        setSignInSubmitInProgress(false);
        clearSignInFormDraft();
      }
    },
    [form, router, signIn]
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
