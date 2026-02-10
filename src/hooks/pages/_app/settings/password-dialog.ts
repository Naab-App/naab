import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useStore } from '@tanstack/react-store';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import { useBreakpoint } from '@/hooks/common';
import { authClient } from '@/lib/auth-client';
import {
  createPasswordDialogFormSchema,
  type PasswordDialogFormSchema
} from '@/schemas/pages/_app/settings';
import {
  createVerifyOtpFormSchema,
  EMAIL_OTP_LENGTH,
  type VerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import {
  getApiError,
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

const RESEND_COOLDOWN_MS = 60_000;

interface UsePasswordDialogProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  hasPassword: boolean;
  skipInitialOtp?: boolean;
}

export type PasswordDialogStep = 'verify' | 'password';
export type PasswordDialogHook = ReturnType<typeof usePasswordDialog>;

function isOtpStepError(error: unknown) {
  const apiError = getApiError(error);
  const code = apiError.getCode();
  const message = apiError.message.toUpperCase();

  return (
    code === 'OTP_INVALID' ||
    code === 'OTP_EXPIRED' ||
    code === 'INVALID_OTP' ||
    message === 'OTP_INVALID' ||
    message === 'OTP_EXPIRED' ||
    message === 'INVALID_OTP'
  );
}

export function usePasswordDialog(props: UsePasswordDialogProps) {
  const { t } = useTranslation();
  const email = props.email;
  const hasPassword = props.hasPassword;
  const isOpen = props.isOpen;
  const onClose = props.onClose;
  const skipInitialOtp = props.skipInitialOtp ?? false;
  const queryClient = useQueryClient();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const [step, setStep] = useState<PasswordDialogStep>('verify');
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
  const [resendAvailableAt, setResendAvailableAt] = useState<Date | null>(null);
  const [verifiedOtp, setVerifiedOtp] = useState<string | null>(null);
  const hasSentInitialOtpRef = useRef(false);
  const otpInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const otpFormSchema = useMemo(
    () => createVerifyOtpFormSchema(t, EMAIL_OTP_LENGTH),
    [t]
  );
  const passwordFormSchema = useMemo(
    () => createPasswordDialogFormSchema(t),
    [t]
  );

  const otpForm = useForm({
    defaultValues: { code: '' } as VerifyOtpFormSchema,
    validators: {
      onSubmit: otpFormSchema
    },
    onSubmit: async ({ value }) => {
      return await verifyOtp(value.code);
    }
  });

  const passwordForm = useForm({
    defaultValues: {
      password: '',
      confirmPassword: ''
    } as PasswordDialogFormSchema,
    validators: {
      onSubmit: passwordFormSchema
    },
    onSubmit: async ({ value }) => {
      await submitPassword(value.password);
    }
  });

  const code = useStore(otpForm.store, (s) => s.values.code) ?? '';
  const isOtpComplete = code.length === EMAIL_OTP_LENGTH;
  const isBusy = isSendingCode || isVerifyingOtp || isSubmittingPassword;
  const isResendCooldownActive = Boolean(resendAvailableAt);

  const sendOtp = useCallback(async () => {
    if (!email) {
      return false;
    }
    setIsSendingCode(true);
    try {
      const response = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: 'forget-password'
      });
      if (response.error) {
        handleApiError(response.error);
        return false;
      }
      const nextAvailableAt = Date.now() + RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    } finally {
      setIsSendingCode(false);
    }
  }, [email]);

  useEffect(() => {
    if (!isOpen) {
      setStep('verify');
      otpForm.update({ defaultValues: { code: '' } as VerifyOtpFormSchema });
      otpForm.reset();
      passwordForm.update({
        defaultValues: {
          password: '',
          confirmPassword: ''
        } as PasswordDialogFormSchema
      });
      passwordForm.reset();
      setResendAvailableAt(null);
      setVerifiedOtp(null);
      setIsSendingCode(false);
      setIsVerifyingOtp(false);
      setIsSubmittingPassword(false);
      hasSentInitialOtpRef.current = false;
      return;
    }
    if (!email || hasSentInitialOtpRef.current) {
      return;
    }
    hasSentInitialOtpRef.current = true;
    if (skipInitialOtp) {
      setResendAvailableAt(new Date(Date.now() + RESEND_COOLDOWN_MS));
      return;
    }
    const sendInitialOtp = async () => {
      await sendOtp();
    };
    sendInitialOtp();
  }, [email, isOpen, otpForm, passwordForm, sendOtp, skipInitialOtp]);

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

  useEffect(() => {
    if (step !== 'password' || !shouldAutoFocus) {
      return;
    }
    const timeoutId = setTimeout(() => {
      passwordInputRef.current?.focus();
    }, 100);
    return () => clearTimeout(timeoutId);
  }, [shouldAutoFocus, step]);

  useEffect(() => {
    if (isVerifyingOtp || step !== 'verify') {
      return;
    }
    const handleClick = () => {
      otpInputRef.current?.focus();
    };
    document.addEventListener('click', handleClick);
    return () => {
      document.removeEventListener('click', handleClick);
    };
  }, [isVerifyingOtp, step]);

  const verifyOtp = useCallback(
    async (otp: string) => {
      if (!email) {
        return;
      }
      setIsVerifyingOtp(true);
      try {
        const response = await authClient.emailOtp.checkVerificationOtp({
          email,
          otp,
          type: 'forget-password'
        });
        if (response.error) {
          setIsVerifyingOtp(false);
          return handleFormApiError(response.error, {
            code: 'code',
            otp: 'code'
          });
        }
        setVerifiedOtp(otp);
        setStep('password');
      } catch (error) {
        setIsVerifyingOtp(false);
        return handleFormApiError(error, {
          code: 'code',
          otp: 'code'
        });
      } finally {
        setIsVerifyingOtp(false);
      }
    },
    [email]
  );

  const submitPassword = useCallback(
    async (newPassword: string) => {
      if (!email || !verifiedOtp) {
        return;
      }
      setIsSubmittingPassword(true);
      try {
        const response = await authClient.emailOtp.resetPassword({
          email,
          otp: verifiedOtp,
          password: newPassword
        });
        if (response.error) {
          if (isOtpStepError(response.error)) {
            setStep('verify');
            setVerifiedOtp(null);
            otpForm.setFieldValue('code', '');
            setIsSubmittingPassword(false);
            return handleFormApiError(response.error, {
              code: 'code',
              otp: 'code'
            });
          }
          setIsSubmittingPassword(false);
          return handleFormApiError(response.error);
        }
        toast.success(
          t(
            hasPassword
              ? 'settings.password.changeDialog.success'
              : 'settings.password.setDialog.success'
          )
        );
        await queryClient.invalidateQueries({
          queryKey: api.auth.keys.getSession
        });
        await queryClient.invalidateQueries({
          queryKey: api.auth.keys.listAccounts
        });
        onClose();
      } catch (error) {
        if (isOtpStepError(error)) {
          setStep('verify');
          setVerifiedOtp(null);
          otpForm.setFieldValue('code', '');
          setIsSubmittingPassword(false);
          return handleFormApiError(error, {
            code: 'code',
            otp: 'code'
          });
        }
        setIsSubmittingPassword(false);
        return handleFormApiError(error);
      } finally {
        setIsSubmittingPassword(false);
      }
    },
    [email, hasPassword, onClose, otpForm, queryClient, t, verifiedOtp]
  );

  const onResend = useCallback(async () => {
    await sendOtp();
  }, [sendOtp]);

  const handleClose = useCallback(() => {
    if (isBusy) {
      return;
    }
    onClose();
  }, [isBusy, onClose]);

  return {
    step,
    otpForm,
    passwordForm,
    otpInputRef,
    passwordInputRef,
    isSendingCode,
    isVerifyingOtp,
    isSubmittingPassword,
    isOtpComplete,
    otpLength: EMAIL_OTP_LENGTH,
    isResendCooldownActive,
    resendAvailableAt,
    onResend,
    handleClose
  };
}
