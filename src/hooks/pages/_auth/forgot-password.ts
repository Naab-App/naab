import { useMemo, useState } from 'react';

import { authClient } from '@/lib/auth-client';
import {
  type ForgotPasswordFormSchema,
  createForgotPasswordFormSchema
} from '@/schemas/pages/_auth/forgot-password';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/forgot-password';
import { handleApiError } from '@/utils/common/handle-api-error';

export type ForgotPasswordHook = ReturnType<typeof useForgotPassword>;

export function useForgotPassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const formSchema = useMemo(() => createForgotPasswordFormSchema(t), [t]);
  const form = useForm<ForgotPasswordFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const onSubmit = form.handleSubmit(async (values) => {
    setIsLoading(true);
    try {
      const response = await authClient.emailOtp.sendVerificationOtp({
        email: values.email,
        type: 'forget-password'
      });
      if (response.error) {
        handleApiError(response.error, {
          endpoint: '/api/auth/email-otp/send-verification-otp'
        });
        setIsLoading(false);
        return;
      }
      router.navigate({
        to: '/verify-otp',
        search: { email: values.email, type: 'reset-password' },
        replace: true
      });
    } catch (error) {
      handleApiError(error, {
        endpoint: '/api/auth/email-otp/send-verification-otp'
      });
      setIsLoading(false);
    }
  });
  return {
    form,
    onSubmit,
    isLoading
  };
}
