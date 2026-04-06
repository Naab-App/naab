import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import {
  OTP_RESEND_COOLDOWN_MS,
  clearOtpResendCooldown,
  getOtpResendFlowFromVerifyOtpType,
  persistOtpResendNotBefore,
  resolveInitialResendAvailableAt
} from '@/lib/otp-resend-cooldown';
import { writeResetPasswordContext } from '@/lib/reset-password-context';
import { syncFreshAuthSession } from '@/lib/sync-auth-session';
import {
  EMAIL_OTP_LENGTH,
  TWO_FACTOR_OTP_LENGTH,
  type VerifyOtpFormSchema,
  createVerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearch } from '@tanstack/react-router';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/verify-otp';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import {
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

export type VerifyOtpHook = ReturnType<typeof useVerifyOtp>;

export function useVerifyOtp() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { email, type, invitationId } = useSearch({
    from: '/_auth/verify-otp'
  });
  const isTwoFactorFlow = type === 'two-factor';
  const otpLength = isTwoFactorFlow ? TWO_FACTOR_OTP_LENGTH : EMAIL_OTP_LENGTH;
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

  useEffect(() => {
    if (!canAutoFocus()) {
      return;
    }

    const handleClick = () => {
      if (!isVerifying) {
        inputRef.current?.focus();
      }
    };
    document.addEventListener('click', handleClick);

    return () => {
      document.removeEventListener('click', handleClick);
    };
  }, [isVerifying]);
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
    const emailForStorage = flow === 'two-factor' ? null : (email ?? null);
    if (flow !== 'two-factor' && !emailForStorage) {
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
  const hasEmail = Boolean(email);
  const canResend = hasEmail || isTwoFactorFlow;
  const isResendCooldownActive = Boolean(resendAvailableAt);
  const isResetPasswordFlow = type === 'reset-password';
  const hasSentInitialOtp = useRef(false);
  useEffect(() => {
    if (!isTwoFactorFlow || hasSentInitialOtp.current) {
      return;
    }
    hasSentInitialOtp.current = true;
    const sendInitialOtp = async () => {
      try {
        const response = await authClient.twoFactor.sendOtp();
        if (response.error) {
          return;
        }
        const nextAvailableAt = Date.now() + OTP_RESEND_COOLDOWN_MS;
        setResendAvailableAt(new Date(nextAvailableAt));
        persistOtpResendNotBefore('two-factor', null, nextAvailableAt);
      } catch {
        void 0;
      }
    };
    sendInitialOtp();
  }, [isTwoFactorFlow]);
  const verifyOtp = useCallback(
    async (otp: string) => {
      if (!email && !isTwoFactorFlow) {
        handleApiError(new Error('Email address is required for verification'));

        return;
      }
      setIsVerifying(true);
      try {
        if (isTwoFactorFlow) {
          const response = await authClient.twoFactor.verifyOtp({
            code: otp
          });
          if (response.error) {
            handleFormApiError(response.error, form, { code: 'code' });
            setIsVerifying(false);

            return;
          }
          clearOtpResendCooldown('two-factor', null);
          await syncFreshAuthSession(queryClient);
          if (invitationId) {
            router.navigate({
              to: '/accept-invitation/$invitationId',
              params: { invitationId },
              replace: true
            });
          } else {
            router.navigate({
              to: '/select-clinic',
              replace: true
            });
          }
        } else if (isResetPasswordFlow) {
          if (!email) {
            setIsVerifying(false);

            return;
          }

          const response = await authClient.emailOtp.checkVerificationOtp({
            email,
            otp,
            type: 'forget-password'
          });
          if (response.error) {
            handleFormApiError(response.error, form, {
              code: 'code',
              otp: 'code'
            });
            setIsVerifying(false);

            return;
          }
          clearOtpResendCooldown('reset-password', email);
          writeResetPasswordContext({ email, otp });
          router.navigate({
            to: '/set-new-password',
            replace: true
          });
        } else {
          if (!email) {
            setIsVerifying(false);

            return;
          }

          const response = await authClient.emailOtp.verifyEmail({
            email,
            otp
          });
          if (response.error) {
            handleFormApiError(response.error, form, {
              code: 'code',
              otp: 'code'
            });
            setIsVerifying(false);

            return;
          }
          clearOtpResendCooldown('email-verification', email);
          await syncFreshAuthSession(queryClient);
          if (invitationId) {
            router.navigate({
              to: '/accept-invitation/$invitationId',
              params: { invitationId },
              replace: true
            });
          } else {
            router.navigate({
              to: '/select-clinic',
              replace: true
            });
          }
        }
      } catch (error) {
        handleFormApiError(error, form, { code: 'code', otp: 'code' });
        setIsVerifying(false);
      }
    },
    [
      email,
      form,
      invitationId,
      isResetPasswordFlow,
      isTwoFactorFlow,
      queryClient,
      router
    ]
  );
  const onSubmit = form.handleSubmit(async (values) => {
    await verifyOtp(values.code);
  });
  const onResend = async () => {
    if (!email && !isTwoFactorFlow) {
      return;
    }
    setIsResending(true);
    try {
      if (isTwoFactorFlow) {
        const response = await authClient.twoFactor.sendOtp();
        if (response.error) {
          handleApiError(response.error);

          return;
        }
      } else {
        if (!email) {
          return;
        }

        const response = isResetPasswordFlow
          ? await authClient.emailOtp.requestPasswordReset({
              email
            })
          : await authClient.emailOtp.sendVerificationOtp({
              email,
              type: 'email-verification'
            });
        if (response.error) {
          handleApiError(response.error);

          return;
        }
      }
      const flow = getOtpResendFlowFromVerifyOtpType(type);
      if (!flow) {
        return;
      }
      const emailForStorage = flow === 'two-factor' ? null : (email ?? null);
      if (flow !== 'two-factor' && !emailForStorage) {
        return;
      }
      const nextAvailableAt = Date.now() + OTP_RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
      persistOtpResendNotBefore(flow, emailForStorage, nextAvailableAt);
    } catch (error) {
      handleApiError(error);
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
    isResetPasswordFlow,
    isTwoFactorFlow
  };
}
