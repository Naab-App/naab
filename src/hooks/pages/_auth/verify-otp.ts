import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  OTP_RESEND_COOLDOWN_MS,
  clearOtpResendCooldown,
  getOtpResendFlowFromVerifyOtpType,
  persistOtpResendNotBefore,
  resolveInitialResendAvailableAt
} from '@/lib/auth/otp-resend-cooldown';
import { waitForAuthenticatedConvexAuthSession } from '@/lib/convex/auth-session';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { handleConvexError } from '@/lib/errors';
import {
  EMAIL_OTP_LENGTH,
  type VerifyOtpFormSchema,
  createVerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearch } from '@tanstack/react-router';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/verify-otp';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex-setup-entry';

export type VerifyOtpHook = ReturnType<typeof useVerifyOtp>;

export function useVerifyOtp() {
  const { t } = useTranslation();
  const router = useRouter();
  const { signIn } = authHooks.useAuthActions();
  const { email, type } = useSearch({ from: '/_auth/verify-otp' });
  const isResetPasswordFlow = type === 'reset-password';
  const isEmailVerificationFlow = type === 'email-verification';
  const otpLength = EMAIL_OTP_LENGTH;
  const formSchema = useMemo(
    () => createVerifyOtpFormSchema(t, otpLength),
    [t, otpLength]
  );
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendAvailableAt, setResendAvailableAt] = useState<Date | null>(() =>
    resolveInitialResendAvailableAt(type, email)
  );
  const form = useForm<VerifyOtpFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const inputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (!canAutoFocus()) {
      return;
    }

    inputRef.current?.focus();
  }, []);
  const code = useWatch({ control: form.control, name: 'code' }) ?? '';
  const isOtpComplete = code.length === otpLength;
  useEffect(() => {
    setResendAvailableAt(resolveInitialResendAvailableAt(type, email));
  }, [type, email]);
  useEffect(() => {
    if (!resendAvailableAt) {
      return;
    }
    const msRemaining = resendAvailableAt.getTime() - Date.now();
    const flow = getOtpResendFlowFromVerifyOtpType(type);
    if (!flow) {
      return;
    }
    const emailForStorage = email ?? null;
    if (!emailForStorage) {
      return;
    }
    if (msRemaining <= 0) {
      setResendAvailableAt(null);
      clearOtpResendCooldown(flow, emailForStorage);

      return;
    }
    const timeoutId = window.setTimeout(() => {
      setResendAvailableAt(null);
      clearOtpResendCooldown(flow, emailForStorage);
    }, msRemaining + 1000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [resendAvailableAt, type, email]);
  const hasEmail = !!email;
  const canResend =
    hasEmail && (isEmailVerificationFlow || isResetPasswordFlow);
  const isResendCooldownActive = !!resendAvailableAt;
  const verifyOtp = useCallback(
    async (otp: string) => {
      if (!email) {
        handleConvexError(
          new Error('Email address is required for verification')
        );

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
        handleConvexError(new Error('Unsupported verification flow'));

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
          handleConvexError(new Error('Verification did not complete'), {
            form
          });
          setIsVerifying(false);

          return;
        }
        clearOtpResendCooldown('email-verification', email);
        const session = await waitForAuthenticatedConvexAuthSession();
        if (!session.isAuthenticated) {
          throw new Error('Verification did not complete');
        }

        const target = await resolveConvexSetupEntryPath();
        router.navigate({
          to: target,
          replace: true
        });
      } catch (error) {
        handleConvexError(error, { form });
        setIsVerifying(false);
      }
    },
    [email, form, isEmailVerificationFlow, isResetPasswordFlow, router, signIn]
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
      const emailForStorage = email ?? null;
      if (!emailForStorage) {
        return;
      }
      const nextAvailableAt = Date.now() + OTP_RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
      persistOtpResendNotBefore(flow, emailForStorage, nextAvailableAt);
    } catch (error) {
      handleConvexError(error);
    } finally {
      setIsResending(false);
    }
  };

  return {
    form,
    onSubmit,
    otpLength,
    inputRef,
    isOtpComplete,
    isVerifying,
    isResending,
    onResend,
    resendAvailableAt,
    hasEmail,
    canResend,
    isResendCooldownActive,
    email,
    type,
    isResetPasswordFlow
  };
}
