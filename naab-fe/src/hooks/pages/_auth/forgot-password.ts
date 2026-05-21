import { useEffect, useMemo, useState } from 'react';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { handleError } from '@/lib/errors';
import {
  type ForgotPasswordFormSchema,
  createForgotPasswordFormSchema
} from '@/schemas/pages/_auth/forgot-password';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from '@tanstack/react-router';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/forgot-password';
import {
  OTP_RESEND_COOLDOWN_MS,
  persistOtpResendNotBefore
} from '@/utils/core/auth/otp-resend-cooldown';
import { clearResetPasswordContext } from '@/utils/core/auth/reset-password-context';

function nextOtpResendNotBefore(): number {
  return Date.now() + OTP_RESEND_COOLDOWN_MS;
}

export type ForgotPasswordHook = ReturnType<typeof useForgotPassword>;

export function useForgotPassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const { signIn } = authHooks.useAuthActions();
  const [isLoading, setIsLoading] = useState(false);
  const formSchema = useMemo(() => createForgotPasswordFormSchema(t), [t]);
  useEffect(() => {
    clearResetPasswordContext();
  }, []);
  const form = useAppForm<ForgotPasswordFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const onSubmit = form.handleSubmit(async (values) => {
    setIsLoading(true);
    try {
      await signIn('password', {
        flow: 'reset',
        email: values.email
      });
      persistOtpResendNotBefore(
        'reset-password',
        values.email,
        nextOtpResendNotBefore()
      );
      router.navigate({
        to: '/verify-otp',
        search: { email: values.email, type: 'reset-password' },
        replace: true
      });
    } catch (error) {
      handleError(error, { form });
      setIsLoading(false);
    }
  });

  return {
    form,
    onSubmit,
    isLoading
  };
}
