import { useCallback, useRef, useState } from 'react';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { handleError } from '@/lib/errors';
import {
  EMAIL_OTP_LENGTH,
  type VerifyOtpFormSchema,
  createVerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import { ERROR_CODES } from '@naab/shared/errors';
import { useRouter, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/verify-otp';
import { useAuthForm } from '@/hooks/pages/_auth/use-auth-form';
import { useOtpResendAvailability } from '@/hooks/pages/_auth/otp-resend-availability';
import { focusAutoFocusTarget } from '@/utils/common/can-auto-focus';
import { hapticTap } from '@/utils/common/haptics';
import { INVALID_VERIFICATION_CODE_MODE_OVERRIDES } from '@/utils/core/auth/auth-error-overrides';
import { isConvexAuthInvalidVerificationCode } from '@/utils/core/auth/convex-auth-invalid-code';
import { navigateAfterAuthenticatedSignIn } from '@/utils/core/auth/navigate-after-auth';
import {
  OTP_RESEND_COOLDOWN_MS,
  clearOtpResendCooldown,
  getOtpResendFlowFromVerifyOtpType,
  persistOtpResendNotBefore
} from '@/utils/core/auth/otp-resend-cooldown';

export function useVerifyOtp() {
  const { t } = useTranslation();
  const router = useRouter();
  const { signIn } = authHooks.useAuthActions();
  const { email, type } = useSearch({ from: '/_auth/verify-otp' });
  const isResetPasswordFlow = type === 'reset-password';
  const isEmailVerificationFlow = type === 'email-verification';
  const otpLength = EMAIL_OTP_LENGTH;
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const {
    resendAvailableAt,
    resendCooldownSecondsRemaining,
    setResendAvailableAt,
    isResendCooldownActive
  } = useOtpResendAvailability(type, email);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const createSchema = useCallback(
    (translate: Parameters<typeof createVerifyOtpFormSchema>[0]) =>
      createVerifyOtpFormSchema(translate, otpLength),
    [otpLength]
  );
  const form = useAuthForm<VerifyOtpFormSchema>({
    createSchema,
    defaultValues: FORM_DEFAULT_VALUES
  });

  const clearRejectedOtpCode = useCallback(() => {
    form.reset(FORM_DEFAULT_VALUES);
    window.requestAnimationFrame(() => {
      if (focusAutoFocusTarget(inputRef.current)) {
        inputRef.current?.setSelectionRange(0, 0);
      }
    });
  }, [form]);

  const handleInvalidVerificationCode = useCallback(
    (error: unknown): void => {
      if (isConvexAuthInvalidVerificationCode(error)) {
        hapticTap('medium');
        toast.error(t('errors.code.INVALID_VERIFICATION_CODE'));
        setIsVerifying(false);
        clearRejectedOtpCode();

        return;
      }

      const { code } = handleError(error, {
        form,
        modeOverrides: INVALID_VERIFICATION_CODE_MODE_OVERRIDES
      });
      setIsVerifying(false);

      if (code === ERROR_CODES.INVALID_VERIFICATION_CODE) {
        hapticTap('medium');
        clearRejectedOtpCode();
      }
    },
    [clearRejectedOtpCode, form, t]
  );

  const hasEmail = !!email;
  const canResend =
    hasEmail && (isEmailVerificationFlow || isResetPasswordFlow);

  const verifyOtp = useCallback(
    async (otp: string) => {
      if (!email) {
        handleError(new Error('Email address is required for verification'));

        return;
      }

      if (isResetPasswordFlow) {
        await router.navigate({
          to: '/set-new-password',
          search: { email, otp },
          replace: true
        });

        return;
      }

      if (!isEmailVerificationFlow) {
        handleError(new Error('Unsupported verification flow'));

        return;
      }

      setIsVerifying(true);
      try {
        const result = await signIn('password', {
          email,
          code: otp,
          flow: 'email-verification'
        });
        if (!result.signingIn) {
          handleError(new Error('Verification did not complete'), {
            form
          });
          setIsVerifying(false);

          return;
        }

        clearOtpResendCooldown('email-verification', email);
        await navigateAfterAuthenticatedSignIn({
          router,
          incompleteMessage: 'Verification did not complete'
        });
      } catch (error) {
        handleInvalidVerificationCode(error);
      }
    },
    [
      email,
      form,
      handleInvalidVerificationCode,
      isEmailVerificationFlow,
      isResetPasswordFlow,
      router,
      signIn
    ]
  );

  const onSubmit = form.handleSubmit(async (values) => {
    await verifyOtp(values.code);
  });

  const onResend = async () => {
    if (!email) {
      return;
    }

    setIsResending(true);
    try {
      if (isResetPasswordFlow) {
        await signIn('password', {
          email,
          flow: 'reset'
        });
      } else if (isEmailVerificationFlow) {
        await signIn('password', {
          email,
          flow: 'email-verification'
        });
      } else {
        return;
      }

      const flow = getOtpResendFlowFromVerifyOtpType(type);
      if (!flow) {
        return;
      }

      const nextAvailableAt = Date.now() + OTP_RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
      persistOtpResendNotBefore(flow, email, nextAvailableAt);
    } catch (error) {
      handleError(error);
    } finally {
      setIsResending(false);
    }
  };

  return {
    form,
    onSubmit,
    inputRef,
    otpLength,
    isVerifying,
    isResending,
    onResend,
    resendAvailableAt,
    resendCooldownSecondsRemaining,
    hasEmail,
    canResend,
    isResendCooldownActive,
    email,
    type,
    isResetPasswordFlow
  };
}
