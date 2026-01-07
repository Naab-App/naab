import { useMemo, useState } from 'react';

import { authKeys } from '@/api/auth';
import { authClient } from '@/lib/auth-client';
import {
  type SignUpFormSchema,
  createSignUpFormSchema
} from '@/schemas/pages/_auth/sign-up';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-up';
import { handleApiError } from '@/utils/common/handle-api-error';
import {
  clearPendingEmailVerification,
  setPendingEmailVerification
} from '@/utils/common/pending-email-verification';

export type SignUpHook = ReturnType<typeof useSignUp>;

export function useSignUp() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);

  const formSchema = useMemo(() => createSignUpFormSchema(t), [t]);

  const form = useForm<SignUpFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setIsLoading(true);
    try {
      const response = await authClient.signUp.email({
        name: values.name,
        email: values.email,
        password: values.password
      });
      if (response.error) {
        handleApiError(response.error);
        return;
      }
      const emailVerified = response.data?.user?.emailVerified ?? false;
      if (emailVerified) {
        clearPendingEmailVerification();
        await queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        router.navigate({ to: '/dashboard', replace: true });
      } else {
        // Send OTP for email verification
        const otpResponse = await authClient.emailOtp.sendVerificationOtp({
          email: values.email,
          type: 'email-verification'
        });
        if (otpResponse.error) {
          handleApiError(otpResponse.error);
          return;
        }
        setPendingEmailVerification({
          email: values.email,
          createdAt: Date.now()
        });
        await queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        router.navigate({ to: '/verify-email', replace: true });
      }
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsLoading(false);
    }
  });

  const onGoogleLogin = async () => {
    setIsLoading(true);
    try {
      const response = await authClient.signIn.social({
        provider: 'google',
        callbackURL: `${window.location.origin}/dashboard`
      });
      if (response?.error) {
        handleApiError(response.error);
        setIsLoading(false);
      }
    } catch (error) {
      handleApiError(error);
      setIsLoading(false);
    }
  };

  return {
    form,
    onSubmit,
    onGoogleLogin,
    isLoading
  };
}
