import { useEffect, useMemo, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-up';
import { authClient } from '@/lib/auth-client';
import {
  createSignUpFormSchema,
  type SignUpFormSchema
} from '@/schemas/pages/_auth/sign-up';
import {
  getOAuthErrorMessage,
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

import { useInvitationData } from './use-invitation-data';

export type SignUpHook = ReturnType<typeof useSignUp>;

export function useSignUp() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    invitationId,
    error: oauthError,
    error_description: oauthErrorDescription
  } = useSearch({ from: '/_auth/sign-up' });
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isFacebookLoading, setIsFacebookLoading] = useState(false);
  const { invitation, isLoading: isInvitationLoading } =
    useInvitationData(invitationId);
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
        to: '/sign-up',
        search: invitationId ? { invitationId } : undefined,
        replace: true
      });
    }
  }, [oauthError, oauthErrorDescription, router, invitationId]);

  const formSchema = useMemo(() => createSignUpFormSchema(t), [t]);

  const form = useForm({
    defaultValues: FORM_DEFAULT_VALUES as SignUpFormSchema,
    validators: {
      onSubmit: formSchema
    },
    onSubmit: async ({ value }) => {
      setIsEmailLoading(true);
      try {
        const fullName = `${value.firstName} ${value.lastName}`.trim();
        const response = await authClient.signUp.email({
          name: fullName,
          email: value.email,
          password: value.password
        });
        if (response.error) {
          setIsEmailLoading(false);
          return handleFormApiError(response.error);
        }
        const emailVerified = response.data?.user?.emailVerified ?? false;
        if (emailVerified) {
          queryClient.removeQueries({ queryKey: api.auth.keys.getSession });
          router.navigate({
            to: '/select-clinic',
            replace: true
          });
        } else {
          const otpResponse = await authClient.emailOtp.sendVerificationOtp({
            email: value.email,
            type: 'email-verification'
          });
          if (otpResponse.error) {
            setIsEmailLoading(false);
            return handleFormApiError(otpResponse.error);
          }
          await queryClient.invalidateQueries({
            queryKey: api.auth.keys.getSession
          });
          router.navigate({
            to: '/verify-otp',
            search: {
              email: value.email,
              type: 'email-verification',
              invitationId
            },
            replace: true
          });
        }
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
      ? `${baseUrl}/sign-up?invitationId=${invitationId}`
      : `${baseUrl}/sign-up`;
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

  const isLoading = isEmailLoading || isGoogleLoading || isFacebookLoading;

  return {
    form,
    onGoogleLogin,
    onFacebookLogin,
    isLoading,
    isEmailLoading,
    isGoogleLoading,
    isFacebookLoading,
    invitationId,
    invitation,
    isInvitationLoading
  };
}
