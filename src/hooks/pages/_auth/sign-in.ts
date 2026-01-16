import { useEffect, useMemo, useState } from 'react';

import { authKeys, getSessionFn } from '@/api/auth';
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

import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-in';
import { handleApiError } from '@/utils/common/handle-api-error';
import {
  clearPendingEmailVerification,
  setPendingEmailVerification
} from '@/utils/common/pending-email-verification';
import { useInvitationData } from './use-invitation-data';

export type SignInHook = ReturnType<typeof useSignIn>;

export function useSignIn() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { invitationId } = useSearch({ from: '/_auth/sign-in' });
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const {
    invitation,
    isLoading: isInvitationLoading
  } = useInvitationData(invitationId);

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
    setIsEmailLoading(true);
    try {
      const response = await authClient.signIn.email({
        email: values.email,
        password: values.password
      });
      if (response.error) {
        const errorCode = (response.error as { code?: string })?.code;
        if (errorCode === 'EMAIL_NOT_VERIFIED') {
          setPendingEmailVerification({
            email: values.email,
            createdAt: Date.now()
          });
          router.navigate({ to: '/verify-email', replace: true });
          return;
        }
        handleApiError(response.error, { endpoint: '/api/auth/sign-in/email' });
        setIsEmailLoading(false);
        return;
      }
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
    } catch (error) {
      handleApiError(error, { endpoint: '/api/auth/sign-in/email' });
      setIsEmailLoading(false);
    }
  });

  const onGoogleLogin = async () => {
    setIsGoogleLoading(true);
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
        setIsGoogleLoading(false);
      }
    } catch (error) {
      handleApiError(error, { endpoint: '/api/auth/sign-in/social' });
      setIsGoogleLoading(false);
    }
  };

  return {
    form,
    onSubmit,
    onGoogleLogin,
    isEmailLoading,
    isGoogleLoading,
    invitationId,
    invitation,
    isInvitationLoading
  };
}
