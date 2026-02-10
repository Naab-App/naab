import { useEffect, useMemo, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import { setLoggingOutGlobal } from '@/api/openapi-instance';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-in';
import { authClient } from '@/lib/auth-client';
import {
  createSignInFormSchema,
  type SignInFormSchema
} from '@/schemas/pages/_auth/sign-in';
import { useAuthStore } from '@/stores/auth';
import {
  getOAuthErrorMessage,
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

import { useInvitationData } from './use-invitation-data';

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
  const { invitation, isLoading: isInvitationLoading } =
    useInvitationData(invitationId);

  useEffect(() => {
    setLoggingOutGlobal(false);
    useAuthStore.getState().setLoggingOut(false);
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setIsGoogleLoading(false);
        setIsFacebookLoading(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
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

  const form = useForm({
    defaultValues: FORM_DEFAULT_VALUES as SignInFormSchema,
    validators: {
      onSubmit: formSchema
    },
    onSubmit: async ({ value }) => {
      setIsEmailLoading(true);
      try {
        const response = await authClient.signIn.email({
          email: value.email,
          password: value.password
        });
        if (response.error) {
          const errorCode = (response.error as { code?: string })?.code;
          if (errorCode === 'EMAIL_NOT_VERIFIED') {
            const otpResponse = await authClient.emailOtp.sendVerificationOtp({
              email: value.email,
              type: 'email-verification'
            });
            if (otpResponse.error) {
              setIsEmailLoading(false);
              return handleFormApiError(otpResponse.error);
            }
            router.navigate({
              to: '/verify-otp',
              search: {
                email: value.email,
                type: 'email-verification',
                invitationId
              },
              replace: true
            });
            return;
          }
          setIsEmailLoading(false);
          return handleFormApiError(response.error);
        }
        if (
          (response.data as { twoFactorRedirect?: boolean })?.twoFactorRedirect
        ) {
          router.navigate({
            to: '/verify-otp',
            search: { email: value.email, type: 'two-factor', invitationId },
            replace: true
          });
          return;
        }
        queryClient.removeQueries({ queryKey: api.auth.keys.getSession });

        router.navigate({
          to: '/select-clinic',
          replace: true
        });
      } catch (error) {
        setIsEmailLoading(false);
        return handleFormApiError(error);
      }
    }
  });

  useEffect(() => {
    if (invitation?.email) {
      form.setFieldValue('email', invitation.email);
    }
  }, [invitation?.email, form]);

  const buildOAuthCallbacks = () => {
    const baseUrl = window.location.origin;
    const errorCallbackUrl = invitationId
      ? `${baseUrl}/sign-in?invitationId=${invitationId}`
      : `${baseUrl}/sign-in`;
    const callbackUrl = `${baseUrl}/select-clinic`;
    return { callbackUrl, errorCallbackUrl };
  };

  const onGoogleLogin = async () => {
    setIsGoogleLoading(true);
    try {
      const { callbackUrl, errorCallbackUrl } = buildOAuthCallbacks();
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
  };

  const onFacebookLogin = async () => {
    setIsFacebookLoading(true);
    try {
      const { callbackUrl, errorCallbackUrl } = buildOAuthCallbacks();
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
