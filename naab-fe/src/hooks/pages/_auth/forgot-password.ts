import { useEffect, useState } from 'react';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { handleError } from '@/lib/errors';
import type { ForgotPasswordFormSchema } from '@/schemas/pages/_auth/forgot-password';
import { createForgotPasswordFormSchema } from '@/schemas/pages/_auth/forgot-password';
import { useRouter } from '@tanstack/react-router';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/forgot-password';
import { useAuthForm } from '@/hooks/pages/_auth/use-auth-form';
import {
  nextOtpResendNotBefore,
  persistOtpResendNotBefore
} from '@/utils/core/auth/otp-resend-cooldown';
import { clearResetPasswordContext } from '@/utils/core/auth/reset-password-context';

export type ForgotPasswordHook = ReturnType<typeof useForgotPassword>;

export function useForgotPassword() {
  const router = useRouter();
  const { signIn } = authHooks.useAuthActions();
  const [isLoading, setIsLoading] = useState(false);
  const form = useAuthForm<ForgotPasswordFormSchema>({
    createSchema: createForgotPasswordFormSchema,
    defaultValues: FORM_DEFAULT_VALUES
  });

  useEffect(() => {
    clearResetPasswordContext();
  }, []);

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
