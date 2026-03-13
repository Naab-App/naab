import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import { authClient } from '@/lib/auth-client';
import type { PasswordDialogFormSchema } from '@/schemas/pages/_app/settings/password-dialog';
import { createPasswordDialogFormSchema } from '@/schemas/pages/_app/settings/password-dialog';
import {
  EMAIL_OTP_LENGTH,
  type VerifyOtpFormSchema,
  createVerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import {
  getApiError,
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

const RESEND_COOLDOWN_MS = 60_000;

interface UsePasswordDialogOptions {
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

export function usePasswordDialog(options: UsePasswordDialogOptions) {
  const { t } = useTranslation();
  const email = options.email;
  const hasPassword = options.hasPassword;
  const skipInitialOtp = options.skipInitialOtp ?? false;
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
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

  const otpForm = useForm<VerifyOtpFormSchema>({
    defaultValues: { code: '' },
    resolver: zodResolver(otpFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const passwordForm = useForm<PasswordDialogFormSchema>({
    defaultValues: { password: '', confirmPassword: '' },
    resolver: zodResolver(passwordFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const code = useWatch({ control: otpForm.control, name: 'code' }) ?? '';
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
      hasSentInitialOtpRef.current = false;

      return;
    }

    setStep('verify');
    otpForm.reset({ code: '' });
    passwordForm.reset({ password: '', confirmPassword: '' });
    setResendAvailableAt(null);
    setVerifiedOtp(null);
    setIsSendingCode(false);
    setIsVerifyingOtp(false);
    setIsSubmittingPassword(false);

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
    if (step !== 'password' || !canAutoFocus()) {
      return;
    }
    const timeoutId = setTimeout(() => {
      passwordInputRef.current?.focus();
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [step]);

  useEffect(() => {
    if (isVerifyingOtp || step !== 'verify' || !canAutoFocus()) {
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

  const openDialog = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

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
          handleFormApiError(response.error, otpForm, {
            code: 'code',
            otp: 'code'
          });

          return;
        }
        setVerifiedOtp(otp);
        setStep('password');
      } catch (error) {
        handleFormApiError(error, otpForm, {
          code: 'code',
          otp: 'code'
        });
      } finally {
        setIsVerifyingOtp(false);
      }
    },
    [email, otpForm]
  );

  const onOtpSubmit = otpForm.handleSubmit(async (values) => {
    await verifyOtp(values.code);
  });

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
            otpForm.setValue('code', '');
            handleFormApiError(response.error, otpForm, {
              code: 'code',
              otp: 'code'
            });

            return;
          }
          handleFormApiError(response.error, passwordForm);

          return;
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
        closeDialog();
      } catch (error) {
        if (isOtpStepError(error)) {
          setStep('verify');
          setVerifiedOtp(null);
          otpForm.setValue('code', '');
          handleFormApiError(error, otpForm, {
            code: 'code',
            otp: 'code'
          });

          return;
        }
        handleFormApiError(error, passwordForm);
      } finally {
        setIsSubmittingPassword(false);
      }
    },
    [
      email,
      hasPassword,
      closeDialog,
      otpForm,
      passwordForm,
      queryClient,
      t,
      verifiedOtp
    ]
  );

  const onPasswordSubmit = passwordForm.handleSubmit(async (values) => {
    await submitPassword(values.password);
  });

  const onResend = useCallback(async () => {
    await sendOtp();
  }, [sendOtp]);

  const handleClose = useCallback(() => {
    if (isBusy) {
      return;
    }
    closeDialog();
  }, [closeDialog, isBusy]);

  return {
    isOpen,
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
    openDialog,
    closeDialog,
    onOtpSubmit,
    onPasswordSubmit,
    onResend,
    handleClose
  };
}
