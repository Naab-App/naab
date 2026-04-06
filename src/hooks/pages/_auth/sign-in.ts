import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resetUnauthorizedRedirectState, setLoggingOutGlobal } from '@/api';
import { authClient } from '@/lib/auth-client';
import { syncFreshAuthSession } from '@/lib/sync-auth-session';
import {
  type SignInFormSchema,
  createSignInFormSchema
} from '@/schemas/pages/_auth/sign-in';
import { zodResolver } from '@hookform/resolvers/zod';
import type { CredentialResponse } from '@react-oauth/google';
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
    if (invitationId) {
      return;
    }

    const pendingId = sessionStorage.getItem('pendingInvitationId');
    if (!pendingId) {
      return;
    }

    sessionStorage.removeItem('pendingInvitationId');
    router.navigate({
      to: '/sign-in',
      search: { invitationId: pendingId },
      replace: true
    });
  }, [invitationId, router]);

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
      handleFormApiError(error, form);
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
        if (invitationId) {
          sessionStorage.setItem('pendingInvitationId', invitationId);
        }
        const response = await authClient.signIn.social({
          provider: 'google',
          idToken: { token: credentialResponse.credential }
        });
        if (response?.error) {
          sessionStorage.removeItem('pendingInvitationId');
          handleApiError(response.error);
          setIsGoogleLoading(false);

          return;
        }
        sessionStorage.removeItem('pendingInvitationId');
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
        sessionStorage.removeItem('pendingInvitationId');
        handleApiError(error);
        setIsGoogleLoading(false);
      }
    },
    [invitationId, queryClient, router]
  );

  const onGoogleLoginError = useCallback(() => {
    setIsGoogleLoading(false);
    toast.error(t('errors.oauth.default'));
  }, [t]);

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
    onGoogleLoginError,
    onFacebookLogin,
    isEmailLoading,
    isGoogleLoading,
    isFacebookLoading,
    invitationId,
    invitation,
    isInvitationLoading
  };
}
