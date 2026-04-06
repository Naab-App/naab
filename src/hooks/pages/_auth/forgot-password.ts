import { useEffect, useMemo, useState } from 'react';
import { api } from '@/api';
import { authClient } from '@/lib/auth-client';
import {
  OTP_RESEND_COOLDOWN_MS,
  persistOtpResendNotBefore
} from '@/lib/otp-resend-cooldown';
import { clearResetPasswordContext } from '@/lib/reset-password-context';
import {
  type ForgotPasswordFormSchema,
  createForgotPasswordFormSchema
} from '@/schemas/pages/_auth/forgot-password';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/forgot-password';
import { handleFormApiError } from '@/utils/common/handle-api-error';

function nextOtpResendNotBefore(): number {
  return Date.now() + OTP_RESEND_COOLDOWN_MS;
}

export type ForgotPasswordHook = ReturnType<typeof useForgotPassword>;

export function useForgotPassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const formSchema = useMemo(() => createForgotPasswordFormSchema(t), [t]);
  useEffect(() => {
    clearResetPasswordContext();
  }, []);
  const form = useForm<ForgotPasswordFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const onSubmit = form.handleSubmit(async (values) => {
    setIsLoading(true);
    try {
      const response = await authClient.emailOtp.requestPasswordReset({
        email: values.email
      });
      if (response.error) {
        handleFormApiError(response.error, form);
        setIsLoading(false);

        return;
      }
      persistOtpResendNotBefore(
        'reset-password',
        values.email,
        nextOtpResendNotBefore()
      );
      queryClient.removeQueries({ queryKey: api.auth.keys.getSession });
      router.navigate({
        to: '/verify-otp',
        search: { email: values.email, type: 'reset-password' },
        replace: true
      });
    } catch (error) {
      handleFormApiError(error, form);
      setIsLoading(false);
    }
  });

  return {
    form,
    onSubmit,
    isLoading
  };
}
