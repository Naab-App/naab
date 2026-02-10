import { useMemo, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/forgot-password';
import { authClient } from '@/lib/auth-client';
import {
  createForgotPasswordFormSchema,
  type ForgotPasswordFormSchema
} from '@/schemas/pages/_auth/forgot-password';
import { handleFormApiError } from '@/utils/common/handle-api-error';

export type ForgotPasswordHook = ReturnType<typeof useForgotPassword>;

export function useForgotPassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const formSchema = useMemo(() => createForgotPasswordFormSchema(t), [t]);
  const form = useForm({
    defaultValues: FORM_DEFAULT_VALUES as ForgotPasswordFormSchema,
    validators: {
      onSubmit: formSchema
    },
    onSubmit: async ({ value }) => {
      setIsLoading(true);
      try {
        const response = await authClient.emailOtp.sendVerificationOtp({
          email: value.email,
          type: 'forget-password'
        });
        if (response.error) {
          setIsLoading(false);
          return handleFormApiError(response.error);
        }
        router.navigate({
          to: '/verify-otp',
          search: { email: value.email, type: 'reset-password' },
          replace: true
        });
      } catch (error) {
        setIsLoading(false);
        return handleFormApiError(error);
      }
    }
  });
  return {
    form,
    isLoading
  };
}
