import { useMemo, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useRouter, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/set-new-password';
import { authClient } from '@/lib/auth-client';
import {
  createSetNewPasswordFormSchema,
  type SetNewPasswordFormSchema
} from '@/schemas/pages/_auth/set-new-password';
import {
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

export type SetNewPasswordHook = ReturnType<typeof useSetNewPassword>;

export function useSetNewPassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const { email, otp } = useSearch({ from: '/_auth/set-new-password' });
  const [isLoading, setIsLoading] = useState(false);
  const formSchema = useMemo(() => createSetNewPasswordFormSchema(t), [t]);
  const form = useForm({
    defaultValues: FORM_DEFAULT_VALUES as SetNewPasswordFormSchema,
    validators: {
      onSubmit: formSchema
    },
    onSubmit: async ({ value }) => {
      if (!email || !otp) {
        handleApiError(new Error('Missing email or OTP'));
        return;
      }
      setIsLoading(true);
      try {
        const response = await authClient.emailOtp.resetPassword({
          email,
          otp,
          password: value.password
        });
        if (response.error) {
          setIsLoading(false);
          return handleFormApiError(response.error);
        }
        toast.success(t('setNewPassword.success'));
        router.navigate({
          to: '/sign-in',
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
    isLoading,
    email
  };
}
