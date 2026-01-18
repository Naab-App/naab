import { useMemo, useState } from 'react';

import { authClient } from '@/lib/auth-client';
import {
  type SetNewPasswordFormSchema,
  createSetNewPasswordFormSchema
} from '@/schemas/pages/_auth/set-new-password';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearch } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/set-new-password';
import { handleApiError } from '@/utils/common/handle-api-error';

export type SetNewPasswordHook = ReturnType<typeof useSetNewPassword>;

export function useSetNewPassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const { email, otp } = useSearch({ from: '/_auth/set-new-password' });
  const [isLoading, setIsLoading] = useState(false);
  const formSchema = useMemo(() => createSetNewPasswordFormSchema(t), [t]);
  const form = useForm<SetNewPasswordFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const onSubmit = form.handleSubmit(async (values) => {
    if (!email || !otp) {
      handleApiError(new Error('Missing email or OTP'));
      return;
    }
    setIsLoading(true);
    try {
      const response = await authClient.emailOtp.resetPassword({
        email,
        otp,
        password: values.password
      });
      if (response.error) {
        handleApiError(response.error, {
          endpoint: '/api/auth/email-otp/reset-password'
        });
        setIsLoading(false);
        return;
      }
      toast.success(t('setNewPassword.success'));
      router.navigate({
        to: '/sign-in',
        replace: true
      });
    } catch (error) {
      handleApiError(error, {
        endpoint: '/api/auth/email-otp/reset-password'
      });
      setIsLoading(false);
    }
  });
  return {
    form,
    onSubmit,
    isLoading,
    email
  };
}
