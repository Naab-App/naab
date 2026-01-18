import { useEffect, useMemo, useState } from 'react';

import { authKeys } from '@/api/auth';
import { authClient } from '@/lib/auth-client';
import {
  type SignUpFormSchema,
  createSignUpFormSchema
} from '@/schemas/pages/_auth/sign-up';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearch } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-up';
import {
  getOAuthErrorMessage,
  handleApiError
} from '@/utils/common/handle-api-error';
import { toast } from 'sonner';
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
  const {
    invitation,
    isLoading: isInvitationLoading
  } = useInvitationData(invitationId);
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setIsGoogleLoading(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);
  useEffect(() => {
    if (oauthError) {
      const errorMessage = getOAuthErrorMessage(oauthError, oauthErrorDescription);
      toast.error(errorMessage);
      router.navigate({
        to: '/sign-up',
        search: invitationId ? { invitationId } : undefined,
        replace: true
      });
    }
  }, [oauthError, oauthErrorDescription, router, invitationId]);

  const formSchema = useMemo(() => createSignUpFormSchema(t), [t]);

  const form = useForm<SignUpFormSchema>({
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
    setIsEmailLoading(true);
    try {
      const fullName = `${values.firstName} ${values.lastName}`.trim();
      const response = await authClient.signUp.email({
        name: fullName,
        email: values.email,
        password: values.password
      });
      if (response.error) {
        handleApiError(response.error, { endpoint: '/api/auth/sign-up/email' });
        setIsEmailLoading(false);
        return;
      }
      const emailVerified = response.data?.user?.emailVerified ?? false;
      if (emailVerified) {
        queryClient.removeQueries({ queryKey: authKeys.getSession });
        if (invitationId) {
          router.navigate({
            to: `/accept-invitation/${invitationId}`,
            replace: true
          });
          return;
        }
        router.navigate({
          to: '/select-clinic',
          replace: true
        });
      } else {
        const otpResponse = await authClient.emailOtp.sendVerificationOtp({
          email: values.email,
          type: 'email-verification'
        });
        if (otpResponse.error) {
          handleApiError(otpResponse.error, {
            endpoint: '/api/auth/email-otp/send-verification-otp'
          });
          setIsEmailLoading(false);
          return;
        }
        await queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        router.navigate({
          to: '/verify-otp',
          search: { email: values.email, type: 'email-verification', invitationId },
          replace: true
        });
      }
    } catch (error) {
      handleApiError(error, { endpoint: '/api/auth/sign-up/email' });
      setIsEmailLoading(false);
    }
  });

  const onGoogleLogin = async () => {
    setIsGoogleLoading(true);
    try {
      const baseUrl = window.location.origin;
      const errorCallbackUrl = invitationId
        ? `${baseUrl}/sign-up?invitationId=${invitationId}`
        : `${baseUrl}/sign-up`;
      const callbackUrl = invitationId
        ? `${baseUrl}/accept-invitation/${invitationId}`
        : `${baseUrl}/select-clinic`;
      const response = await authClient.signIn.social({
        provider: 'google',
        callbackURL: callbackUrl,
        errorCallbackURL: errorCallbackUrl
      });
      if (response?.error) {
        handleApiError(response.error, {
          endpoint: '/api/auth/sign-in/social'
        });
      }
    } catch (error) {
      handleApiError(error, { endpoint: '/api/auth/sign-in/social' });
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const isLoading = isEmailLoading || isGoogleLoading;

  return {
    form,
    onSubmit,
    onGoogleLogin,
    isLoading,
    isEmailLoading,
    isGoogleLoading,
    invitationId,
    invitation,
    isInvitationLoading
  };
}
