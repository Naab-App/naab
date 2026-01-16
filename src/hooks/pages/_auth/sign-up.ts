import { useEffect, useMemo, useState } from 'react';

import { authKeys, getSessionFn } from '@/api/auth';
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
import { handleApiError } from '@/utils/common/handle-api-error';
import {
  clearPendingEmailVerification,
  setPendingEmailVerification
} from '@/utils/common/pending-email-verification';
import { useInvitationData } from './use-invitation-data';

export type SignUpHook = ReturnType<typeof useSignUp>;

export function useSignUp() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { invitationId } = useSearch({ from: '/_auth/sign-up' });
  const [isLoading, setIsLoading] = useState(false);
  const {
    invitation,
    isLoading: isInvitationLoading
  } = useInvitationData(invitationId);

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
    setIsLoading(true);
    try {
      const response = await authClient.signUp.email({
        name: values.name,
        email: values.email,
        password: values.password
      });
      if (response.error) {
        handleApiError(response.error, { endpoint: '/api/auth/sign-up/email' });
        setIsLoading(false);
        return;
      }
      const emailVerified = response.data?.user?.emailVerified ?? false;
      if (emailVerified) {
        clearPendingEmailVerification();
        queryClient.removeQueries({ queryKey: authKeys.getSession });
        if (invitationId) {
          router.navigate({
            to: `/accept-invitation/${invitationId}`,
            replace: true
          });
          return;
        }
        const session = await getSessionFn();
        const hasActiveOrg = !!session?.data?.session?.activeOrganizationId;
        router.navigate({
          to: hasActiveOrg ? '/dashboard' : '/select-clinic',
          replace: true
        });
      } else {
        // Send OTP for email verification
        const otpResponse = await authClient.emailOtp.sendVerificationOtp({
          email: values.email,
          type: 'email-verification'
        });
        if (otpResponse.error) {
          handleApiError(otpResponse.error, {
            endpoint: '/api/auth/email-otp/send-verification-otp'
          });
          setIsLoading(false);
          return;
        }
        setPendingEmailVerification({
          email: values.email,
          createdAt: Date.now()
        });
        await queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        // Keep loading state until navigation completes for better UX
        if (invitationId) {
          router.navigate({
            to: '/verify-email',
            replace: true,
            search: { invitationId }
          });
          return;
        }
        router.navigate({ to: '/verify-email', replace: true });
      }
    } catch (error) {
      handleApiError(error, { endpoint: '/api/auth/sign-up/email' });
      setIsLoading(false);
    }
  });

  const onGoogleLogin = async () => {
    setIsLoading(true);
    try {
      const callbackUrl = invitationId
        ? `${window.location.origin}/accept-invitation/${invitationId}`
        : `${window.location.origin}/dashboard`;
      const response = await authClient.signIn.social({
        provider: 'google',
        callbackURL: callbackUrl
      });
      if (response?.error) {
        handleApiError(response.error, {
          endpoint: '/api/auth/sign-in/social'
        });
        setIsLoading(false);
      }
    } catch (error) {
      handleApiError(error, { endpoint: '/api/auth/sign-in/social' });
      setIsLoading(false);
    }
  };

  return {
    form,
    onSubmit,
    onGoogleLogin,
    isLoading,
    invitationId,
    invitation,
    isInvitationLoading
  };
}
