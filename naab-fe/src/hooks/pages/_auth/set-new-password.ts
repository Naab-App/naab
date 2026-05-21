import { useMemo, useState } from 'react';
import { clearConvexAuthSession } from '@/lib/convex/auth-session';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { handleError } from '@/lib/errors';
import {
  type SetNewPasswordFormSchema,
  createSetNewPasswordFormSchema
} from '@/schemas/pages/_auth/set-new-password';
import { zodResolver } from '@hookform/resolvers/zod';
import { ERROR_CODES } from '@naab/shared/errors';
import { useRouter } from '@tanstack/react-router';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/set-new-password';
import {
  clearResetPasswordContext,
  readResetPasswordContext
} from '@/utils/core/auth/reset-password-context';

const CONVEX_MODE_OVERRIDES = {
  [ERROR_CODES.INVALID_VERIFICATION_CODE]: 'toast' as const
};

export type SetNewPasswordHook = ReturnType<typeof useSetNewPassword>;

export function useSetNewPassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const { signIn, signOut } = authHooks.useAuthActions();
  const resetPasswordContext = readResetPasswordContext();
  const email = resetPasswordContext?.email ?? null;
  const otp = resetPasswordContext?.otp ?? null;
  const [isLoading, setIsLoading] = useState(false);
  const formSchema = useMemo(() => createSetNewPasswordFormSchema(t), [t]);
  const form = useAppForm<SetNewPasswordFormSchema>({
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
      const result = await signIn('password', {
        flow: 'reset-verification',
        email,
        code: otp,
        newPassword: values.password
      });
      if (!result.signingIn) {
        handleError(new Error('Password reset did not complete'), {
          form,
          modeOverrides: CONVEX_MODE_OVERRIDES
        });
        setIsLoading(false);

        return;
      }
      clearResetPasswordContext();
      try {
        await signOut();
      } catch {
        void 0;
      }
      clearConvexAuthSession();
      toast.success(t('setNewPassword.success'));
      router.navigate({
        to: '/sign-in',
        state: (previousState) => ({
          ...previousState,
          prefilledEmail: email
        }),
        replace: true
      });
    } catch (error) {
      const { code } = handleError(error, {
        form,
        modeOverrides: CONVEX_MODE_OVERRIDES
      });
      setIsLoading(false);

      if (code === ERROR_CODES.INVALID_VERIFICATION_CODE) {
        clearResetPasswordContext();
        router.navigate({
          to: '/forgot-password',
          replace: true
        });
      }
    }
  });

  return {
    form,
    onSubmit,
    isLoading,
    email
  };
}
