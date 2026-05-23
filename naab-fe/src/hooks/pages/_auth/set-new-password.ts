import { useMemo, useState } from 'react';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { handleError } from '@/lib/errors';
import type { SetNewPasswordFormSchema } from '@/schemas/pages/_auth/set-new-password';
import { createSetNewPasswordFormSchema } from '@/schemas/pages/_auth/set-new-password';
import { ERROR_CODES } from '@naab/shared/errors';
import type { AnyRouter } from '@tanstack/react-router';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/set-new-password';
import { useAuthForm } from '@/hooks/pages/_auth/use-auth-form';
import { INVALID_VERIFICATION_CODE_MODE_OVERRIDES } from '@/utils/core/auth/auth-error-overrides';
import { clearAuthSessionSafely } from '@/utils/core/auth/clear-auth-session';
import {
  clearResetPasswordContext,
  readResetPasswordContext
} from '@/utils/core/auth/reset-password-context';

export type SetNewPasswordHook = ReturnType<typeof useSetNewPassword>;

function redirectToForgotPassword(router: AnyRouter) {
  clearResetPasswordContext();
  router.navigate({
    to: '/forgot-password',
    replace: true
  });
}

export function useSetNewPassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const { signIn, signOut } = authHooks.useAuthActions();
  const resetPasswordContext = readResetPasswordContext();
  const email = resetPasswordContext?.email ?? null;
  const otp = resetPasswordContext?.otp ?? null;
  const [isLoading, setIsLoading] = useState(false);
  const form = useAuthForm<SetNewPasswordFormSchema>({
    createSchema: createSetNewPasswordFormSchema,
    defaultValues: FORM_DEFAULT_VALUES
  });

  const onSubmit = form.handleSubmit(async (values) => {
    if (!email || !otp) {
      redirectToForgotPassword(router);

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
          modeOverrides: INVALID_VERIFICATION_CODE_MODE_OVERRIDES
        });
        setIsLoading(false);

        return;
      }

      clearResetPasswordContext();
      await clearAuthSessionSafely(signOut);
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
        modeOverrides: INVALID_VERIFICATION_CODE_MODE_OVERRIDES
      });
      setIsLoading(false);

      if (code === ERROR_CODES.INVALID_VERIFICATION_CODE) {
        redirectToForgotPassword(router);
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
