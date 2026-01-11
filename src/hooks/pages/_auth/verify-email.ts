import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { authKeys } from '@/api/auth';
import { authClient } from '@/lib/auth-client';
import {
  OTP_LENGTH,
  type VerifyEmailFormSchema,
  createVerifyEmailFormSchema
} from '@/schemas/pages/_auth/verify-email';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/verify-email';
import { handleApiError } from '@/utils/common/handle-api-error';
import {
  clearPendingEmailVerification,
  getPendingEmailVerification,
  updatePendingEmailVerification
} from '@/utils/common/pending-email-verification';

const RESEND_COOLDOWN_MS = 60_000;

const getSearchParams = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  return new URLSearchParams(window.location.search);
};

export type VerifyEmailHook = ReturnType<typeof useVerifyEmail>;

export function useVerifyEmail() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = authClient.useSession();

  const formSchema = useMemo(() => createVerifyEmailFormSchema(t), [t]);

  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [pendingEmail, setPendingEmail] = useState(() => {
    const stored = getPendingEmailVerification();
    return stored?.email ?? null;
  });
  const [resendAvailableAt, setResendAvailableAt] = useState<Date | null>(
    () => {
      const stored = getPendingEmailVerification();
      return stored?.resendAvailableAt
        ? new Date(stored.resendAvailableAt)
        : null;
    }
  );

  const form = useForm<VerifyEmailFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const code = useWatch({ control: form.control, name: 'code' }) ?? '';
  const isOtpComplete = code.length === OTP_LENGTH;

  const { emailFromUrl } = useMemo(() => {
    const params = getSearchParams();
    return {
      emailFromUrl: params?.get('email') ?? null
    };
  }, []);

  useEffect(() => {
    if (!emailFromUrl || emailFromUrl === pendingEmail) {
      return;
    }

    updatePendingEmailVerification({ email: emailFromUrl });
    setPendingEmail(emailFromUrl);
  }, [emailFromUrl, pendingEmail]);

  useEffect(() => {
    if (!resendAvailableAt) {
      return;
    }

    const msRemaining = resendAvailableAt.getTime() - Date.now();
    if (msRemaining <= 0) {
      setResendAvailableAt(null);
      updatePendingEmailVerification({ resendAvailableAt: undefined });
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setResendAvailableAt(null);
      updatePendingEmailVerification({ resendAvailableAt: undefined });
    }, msRemaining + 1000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [resendAvailableAt]);

  const email = session.data?.user?.email ?? pendingEmail;
  const hasEmail = Boolean(email);
  const isResendCooldownActive = Boolean(resendAvailableAt);

  const verifyOtp = useCallback(
    async (otp: string) => {
      if (!email) {
        handleApiError(new Error('Email address is required for verification'));
        return;
      }

      setIsVerifying(true);
      try {
        const response = await authClient.emailOtp.verifyEmail({
          email,
          otp
        });

        if (response.error) {
          handleApiError(response.error, {
            endpoint: '/api/auth/email-otp/verify-email'
          });
          setIsVerifying(false);
          return;
        }

        clearPendingEmailVerification();
        setPendingEmail(null);
        setResendAvailableAt(null);

        await queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        const sessionPayload = await authClient.getSession();

        // Keep loading state until navigation completes for better UX
        if (sessionPayload?.data) {
          router.navigate({ to: '/dashboard', replace: true });
        } else {
          router.navigate({ to: '/sign-in', replace: true });
        }
      } catch (error) {
        handleApiError(error, { endpoint: '/api/auth/email-otp/verify-email' });
        setIsVerifying(false);
      }
    },
    [email, queryClient, router]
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
      const response = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: 'email-verification'
      });

      if (response.error) {
        handleApiError(response.error, {
          endpoint: '/api/auth/email-otp/send-verification-otp'
        });
        return;
      }

      const nextAvailableAt = Date.now() + RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
      updatePendingEmailVerification({
        email,
        resendAvailableAt: nextAvailableAt
      });
      setPendingEmail(email);
    } catch (error) {
      handleApiError(error, {
        endpoint: '/api/auth/email-otp/send-verification-otp'
      });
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
