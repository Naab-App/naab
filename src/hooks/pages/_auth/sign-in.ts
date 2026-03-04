import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  api,
  resetUnauthorizedRedirectState,
  setLoggingOutGlobal
} from '@/api';
import { authClient } from '@/lib/auth-client';
import {
  type SignInFormSchema,
  createSignInFormSchema
} from '@/schemas/pages/_auth/sign-in';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearch } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-in';
import { useInvitationData } from '@/hooks/pages/_auth/use-invitation-data';
import { useAuthStore } from '@/stores/auth';
import {
  getOAuthErrorMessage,
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

export type SignInHook = ReturnType<typeof useSignIn>;

const SESSION_SYNC_MAX_ATTEMPTS = 3;
const SESSION_SYNC_RETRY_DELAY_MS = 200;

export function useSignIn() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    invitationId,
    error: oauthError,
    error_description: oauthErrorDescription
  } = useSearch({ from: '/_auth/sign-in' });
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isFacebookLoading, setIsFacebookLoading] = useState(false);
  const emailSubmitInFlightRef = useRef(false);
  const { invitation, isLoading: isInvitationLoading } =
    useInvitationData(invitationId);

  useEffect(() => {
    setLoggingOutGlobal(false);
    resetUnauthorizedRedirectState();
    useAuthStore.getState().setLoggingOut(false);
  }, []);

  useEffect(() => {
    if (oauthError) {
      const errorMessage = getOAuthErrorMessage(
        oauthError,
        oauthErrorDescription
      );
      toast.error(errorMessage);
      router.navigate({
        to: '/sign-in',
        search: invitationId ? { invitationId } : undefined,
        replace: true
      });
    }
  }, [oauthError, oauthErrorDescription, router, invitationId]);

  const formSchema = useMemo(() => createSignInFormSchema(t), [t]);

  const form = useForm<SignInFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (invitation?.email) {
      form.setValue('email', invitation.email);
    }
  }, [invitation?.email, form]);

  const syncFreshSession = useCallback(async () => {
    await queryClient.cancelQueries({ queryKey: api.auth.keys.getSession });
    queryClient.removeQueries({ queryKey: api.auth.keys.getSession });

    for (let attempt = 0; attempt < SESSION_SYNC_MAX_ATTEMPTS; attempt += 1) {
      const sessionResponse = await queryClient.fetchQuery({
        queryKey: api.auth.keys.getSession,
        queryFn: api.auth.functions.getFreshSession,
        staleTime: 0
      });

      if (sessionResponse?.data?.user) {
        return;
      }

      if (attempt < SESSION_SYNC_MAX_ATTEMPTS - 1) {
        await new Promise<void>((resolve) => {
          window.setTimeout(() => {
            resolve();
          }, SESSION_SYNC_RETRY_DELAY_MS);
        });
      }
    }
  }, [queryClient]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (emailSubmitInFlightRef.current) {
      return;
    }
    emailSubmitInFlightRef.current = true;
    setIsEmailLoading(true);
    try {
      const response = await authClient.signIn.email({
        email: values.email,
        password: values.password
      });
      if (response.error) {
        const errorCode = (response.error as { code?: string })?.code;
        if (errorCode === 'EMAIL_NOT_VERIFIED') {
          const otpResponse = await authClient.emailOtp.sendVerificationOtp({
            email: values.email,
            type: 'email-verification'
          });
          if (otpResponse.error) {
            handleFormApiError(otpResponse.error, form);
            setIsEmailLoading(false);

            return;
          }
          router.navigate({
            to: '/verify-otp',
            search: {
              email: values.email,
              type: 'email-verification',
              invitationId
            },
            replace: true
          });

          return;
        }
        handleFormApiError(response.error, form);
        setIsEmailLoading(false);

        return;
      }
      if (
        (response.data as { twoFactorRedirect?: boolean })?.twoFactorRedirect
      ) {
        router.navigate({
          to: '/verify-otp',
          search: { email: values.email, type: 'two-factor', invitationId },
          replace: true
        });

        return;
      }
      await syncFreshSession();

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
      handleFormApiError(error, form);
      setIsEmailLoading(false);
    } finally {
      emailSubmitInFlightRef.current = false;
    }
  });

  const onGoogleLogin = useCallback(async () => {
    setIsGoogleLoading(true);
    try {
      if (invitationId) {
        sessionStorage.setItem('pendingInvitationId', invitationId);
      }
      const baseUrl = window.location.origin;
      const errorCallbackUrl = invitationId
        ? `${baseUrl}/sign-in?invitationId=${invitationId}`
        : `${baseUrl}/sign-in`;
      const callbackUrl = `${baseUrl}/select-clinic`;
      const response = await authClient.signIn.social({
        provider: 'google',
        callbackURL: callbackUrl,
        errorCallbackURL: errorCallbackUrl
      });
      if (response?.error) {
        handleApiError(response.error);
        setIsGoogleLoading(false);
      }
    } catch (error) {
      handleApiError(error);
      setIsGoogleLoading(false);
    }
  }, [invitationId]);

  const onFacebookLogin = async () => {
    setIsFacebookLoading(true);
    try {
      if (invitationId) {
        sessionStorage.setItem('pendingInvitationId', invitationId);
      }
      const baseUrl = window.location.origin;
      const errorCallbackUrl = invitationId
        ? `${baseUrl}/sign-in?invitationId=${invitationId}`
        : `${baseUrl}/sign-in`;
      const callbackUrl = `${baseUrl}/select-clinic`;
      const response = await authClient.signIn.social({
        provider: 'facebook',
        callbackURL: callbackUrl,
        errorCallbackURL: errorCallbackUrl
      });
      if (response?.error) {
        handleApiError(response.error);
        setIsFacebookLoading(false);
      }
    } catch (error) {
      handleApiError(error);
      setIsFacebookLoading(false);
    }
  };

  return {
    form,
    onSubmit,
    onGoogleLogin,
    onFacebookLogin,
    isEmailLoading,
    isGoogleLoading,
    isFacebookLoading,
    invitationId,
    invitation,
    isInvitationLoading
  };
}
