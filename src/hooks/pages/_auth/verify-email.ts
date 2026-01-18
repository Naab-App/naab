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
import { useRouter, useSearch } from '@tanstack/react-router';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/verify-email';
import { handleApiError } from '@/utils/common/handle-api-error';

const RESEND_COOLDOWN_MS = 60_000;

export type VerifyEmailHook = ReturnType<typeof useVerifyEmail>;

export function useVerifyEmail() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { email, invitationId } = useSearch({ from: '/_auth/verify-email' });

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
        await queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        if (invitationId) {
          router.navigate({
            to: `/accept-invitation/${invitationId}`,
            replace: true
          });
          return;
        }
        router.navigate({
          to: '/select-clinic',
          replace: true
        });
      } catch (error) {
        handleApiError(error, { endpoint: '/api/auth/email-otp/verify-email' });
        setIsVerifying(false);
      }
    },
    [email, invitationId, queryClient, router]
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
