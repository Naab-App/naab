import { useMemo, useState } from 'react';
import { clearConvexAuthSession } from '@/lib/convex/auth-session';
import { handleConvexError } from '@/lib/convex/errors';
import {
  clearResetPasswordContext,
  readResetPasswordContext
} from '@/lib/reset-password-context';
import {
  type SetNewPasswordFormSchema,
  createSetNewPasswordFormSchema
} from '@/schemas/pages/_auth/set-new-password';
import { useAuthActions } from '@convex-dev/auth/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ERROR_CODES } from '@shared/errors';
import { useRouter } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/set-new-password';

// This form has no `code` field, so a stale-OTP error would silently bind
// to an unregistered field. Force it to toast instead.
const CONVEX_MODE_OVERRIDES = {
  [ERROR_CODES.INVALID_VERIFICATION_CODE]: 'toast' as const
};

export type SetNewPasswordHook = ReturnType<typeof useSetNewPassword>;

export function useSetNewPassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const { signIn, signOut } = useAuthActions();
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
      const result = await signIn('password', {
        flow: 'reset-verification',
        email,
        code: otp,
        newPassword: values.password
      });
      if (!result.signingIn) {
        handleConvexError(new Error('Password reset did not complete'), {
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
      const { code } = handleConvexError(error, {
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
