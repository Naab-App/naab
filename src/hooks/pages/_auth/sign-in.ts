import { useCallback, useEffect, useMemo, useState } from 'react';

import { authKeys } from '@/api/auth';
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

import { useInvitationData } from './use-invitation-data';
import { useSignInPrefetch } from './use-sign-in-prefetch';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-in';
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
  const setLoggingOut = useAuthStore((state) => state.setLoggingOut);
  const {
    invitationId,
    error: oauthError,
    error_description: oauthErrorDescription
  } = useSearch({ from: '/_auth/sign-in' });
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const { invitation, isLoading: isInvitationLoading } =
    useInvitationData(invitationId);
  const prefetch = useSignInPrefetch();

  // Reset logging out state when landing on sign-in page
  // This ensures the state is cleared after a successful logout
  useEffect(() => {
    setLoggingOut(false);
  }, [setLoggingOut]);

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

  // Hover handler for prefetch optimization
  const onButtonHover = useCallback(async () => {
    const isValid = await form.trigger();
    if (isValid) {
      const values = form.getValues();
      prefetch.onHover(values.email, values.password);
    }
  }, [form, prefetch]);

  const onSubmit = form.handleSubmit(async (values) => {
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
      if (response.data?.twoFactorRedirect) {
        router.navigate({
          to: '/verify-otp',
          search: { email: values.email, type: 'two-factor', invitationId },
          replace: true
        });
        return;
      }
      queryClient.removeQueries({ queryKey: authKeys.getSession });
      // Prefetch select-clinic data before navigation (fire-and-forget)
      prefetch.prefetchPostSignInData();
      router.navigate({
        to: '/select-clinic',
        replace: true
      });
    } catch (error) {
      handleFormApiError(error, form);
      setIsEmailLoading(false);
    }
  });

  const onGoogleLogin = async () => {
    setIsGoogleLoading(true);
    try {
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

  return {
    form,
    onSubmit,
    onButtonHover,
    onGoogleLogin,
    isEmailLoading,
    isGoogleLoading,
    invitationId,
    invitation,
    isInvitationLoading
  };
}
