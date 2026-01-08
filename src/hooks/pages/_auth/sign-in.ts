import { useMemo, useState } from 'react';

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

import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-in';
import { handleApiError } from '@/utils/common/handle-api-error';
import {
  clearPendingEmailVerification,
  setPendingEmailVerification
} from '@/utils/common/pending-email-verification';

export type SignInHook = ReturnType<typeof useSignIn>;

export function useSignIn() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { invitationId } = useSearch({ from: '/_auth/sign-in' });
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const formSchema = useMemo(() => createSignInFormSchema(t), [t]);

  const form = useForm<SignInFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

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
        handleApiError(response.error);
        return;
      }
      clearPendingEmailVerification();
      await queryClient.invalidateQueries({ queryKey: authKeys.getSession });
      if (invitationId) {
        router.navigate({ to: `/accept-invitation/${invitationId}`, replace: true });
        return;
      }
      router.navigate({ to: '/dashboard', replace: true });
    } catch (error) {
      handleApiError(error);
    } finally {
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
        handleApiError(response.error);
      }
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return {
    form,
    onSubmit,
    onGoogleLogin,
    isEmailLoading,
    isGoogleLoading,
    invitationId
  };
}
