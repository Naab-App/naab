import { useEffect, useMemo, useRef, useState } from 'react';
import { waitForAuthenticatedConvexAuthSession } from '@/lib/convex/auth-session';
import { handleConvexError } from '@/lib/convex/errors';
import { OTP_RESEND_COOLDOWN_MS } from '@/lib/otp-resend-cooldown';
import {
  OTP_LENGTH,
  type VerifyEmailFormSchema,
  createVerifyEmailFormSchema
} from '@/schemas/pages/_auth/verify-email';
import { useAuthActions } from '@convex-dev/auth/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearch } from '@tanstack/react-router';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/verify-email';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex-setup-entry';

export type VerifyEmailHook = ReturnType<typeof useVerifyEmail>;

export function useVerifyEmail() {
  const { t } = useTranslation();
  const router = useRouter();
  const { signIn } = useAuthActions();
  const { email } = useSearch({ from: '/_auth/verify-email' });

  const formSchema = useMemo(() => createVerifyEmailFormSchema(t), [t]);

  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendAvailableAt, setResendAvailableAt] = useState<Date | null>(null);

  const form = useForm<VerifyEmailFormSchema>({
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
  const isOtpComplete = code.length === OTP_LENGTH;

  useEffect(() => {
    if (!resendAvailableAt) {
      return;
    }

    const msRemaining = resendAvailableAt.getTime() - Date.now();
    if (msRemaining <= 0) {
      setResendAvailableAt(null);

      return;
    }

    const timeoutId = window.setTimeout(() => {
      setResendAvailableAt(null);
    }, msRemaining + 1000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [resendAvailableAt]);

  const hasEmail = Boolean(email);
  const isResendCooldownActive = Boolean(resendAvailableAt);

  const onSubmit = form.handleSubmit(async (values) => {
    if (!email) {
      handleConvexError(
        new Error('Email address is required for verification')
      );

      return;
    }

    setIsVerifying(true);
    try {
      const result = await signIn('password', {
        email,
        code: values.code,
        flow: 'email-verification'
      });

      if (!result.signingIn) {
        handleConvexError(new Error('Verification did not complete'), {
          form
        });
        setIsVerifying(false);

        return;
      }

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
  });

  const onResend = async () => {
    if (!email) {
      return;
    }

    setIsResending(true);
    try {
      await signIn('password', {
        email,
        flow: 'email-verification'
      });
      setResendAvailableAt(new Date(Date.now() + OTP_RESEND_COOLDOWN_MS));
    } catch (error) {
      handleConvexError(error);
    } finally {
      setIsResending(false);
    }
  };

  return {
    form,
    onSubmit,
    otpLength: OTP_LENGTH,
    inputRef,
    isOtpComplete,
    isVerifying,
    isResending,
    onResend,
    resendAvailableAt,
    hasEmail,
    isResendCooldownActive,
    email
  };
}
