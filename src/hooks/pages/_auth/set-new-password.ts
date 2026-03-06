import { useMemo, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import {
  clearResetPasswordContext,
  readResetPasswordContext
} from '@/lib/reset-password-context';
import {
  type SetNewPasswordFormSchema,
  createSetNewPasswordFormSchema
} from '@/schemas/pages/_auth/set-new-password';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/set-new-password';
import { handleFormApiError } from '@/utils/common/handle-api-error';

export type SetNewPasswordHook = ReturnType<typeof useSetNewPassword>;

export function useSetNewPassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const resetPasswordContext = readResetPasswordContext();
  const email = resetPasswordContext?.email ?? null;
  const otp = resetPasswordContext?.otp ?? null;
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
      clearResetPasswordContext();
      router.navigate({
        to: '/forgot-password',
        replace: true
      });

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
        handleFormApiError(response.error, form);
        setIsLoading(false);

        return;
      }
      clearResetPasswordContext();
      toast.success(t('setNewPassword.success'));
      router.navigate({
        to: '/sign-in',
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
    isLoading,
    email
  };
}
