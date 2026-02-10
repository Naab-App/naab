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
  createTwoFactorPasswordFormSchema,
  type TwoFactorPasswordFormSchema
} from '@/schemas/pages/_app/settings';
import {
  createVerifyOtpFormSchema,
  TWO_FACTOR_OTP_LENGTH,
  type VerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import {
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

const RESEND_COOLDOWN_MS = 60_000;

interface UseTwoFactorDialogProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  isEnabled: boolean;
}

export type TwoFactorDialogStep = 'password' | 'verify';

export type TwoFactorDialogHook = ReturnType<typeof useTwoFactorDialog>;

export function useTwoFactorDialog(props: UseTwoFactorDialogProps) {
  const { isOpen, onClose, isEnabled } = props;
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const queryClient = useQueryClient();
  const otpFormSchema = useMemo(
    () => createVerifyOtpFormSchema(t, TWO_FACTOR_OTP_LENGTH),
    [t]
  );
  const passwordFormSchema = useMemo(
    () => createTwoFactorPasswordFormSchema(t),
    [t]
  );
  const [step, setStep] = useState<TwoFactorDialogStep>('password');
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [resendAvailableAt, setResendAvailableAt] = useState<Date | null>(null);
  const [storedPassword, setStoredPassword] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const otpForm = useForm({
    defaultValues: { code: '' } as VerifyOtpFormSchema,
    validators: {
      onSubmit: otpFormSchema
    },
    onSubmit: async ({ value }) => {
      if (isEnabled) {
        return await verifyDisableOtp(value.code);
      } else {
        return await verifyEnableOtp(value.code);
      }
    }
  });

  const passwordForm = useForm({
    defaultValues: { password: '' } as TwoFactorPasswordFormSchema,
    validators: {
      onSubmit: passwordFormSchema
    },
    onSubmit: async ({ value }) => {
      if (isEnabled) {
        await sendCodeForDisable(value.password);
      } else {
        await sendCodeForEnable(value.password);
      }
    }
  });

  const code = useStore(otpForm.store, (s) => s.values.code) ?? '';
  const isOtpComplete = code.length === TWO_FACTOR_OTP_LENGTH;
  const isResendCooldownActive = Boolean(resendAvailableAt);

  useEffect(() => {
    if (!isOpen) {
      setStep('password');
      otpForm.update({ defaultValues: { code: '' } as VerifyOtpFormSchema });
      otpForm.reset();
      passwordForm.update({
        defaultValues: { password: '' } as TwoFactorPasswordFormSchema
      });
      passwordForm.reset();
      setResendAvailableAt(null);
      setStoredPassword(null);
      setIsSendingCode(false);
      setIsVerifying(false);
    }
  }, [isOpen, otpForm, passwordForm]);

  useEffect(() => {
    if (step === 'password' && shouldAutoFocus) {
      const timeoutId = setTimeout(() => {
        passwordInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timeoutId);
    }
  }, [shouldAutoFocus, step]);

  useEffect(() => {
    if (!isVerifying && step === 'verify') {
      const handleClick = () => {
        inputRef.current?.focus();
      };
      document.addEventListener('click', handleClick);
      return () => {
        document.removeEventListener('click', handleClick);
      };
    }
  }, [isVerifying, step]);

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

  const sendCodeForEnable = useCallback(async (password: string) => {
    setIsSendingCode(true);
    try {
      const enableResponse = await authClient.twoFactor.enable({
        password
      });
      if (enableResponse.error) {
        setIsSendingCode(false);
        return handleFormApiError(enableResponse.error);
      }
      const sendOtpResponse = await authClient.twoFactor.sendOtp();
      if (sendOtpResponse.error) {
        handleApiError(sendOtpResponse.error);
        setIsSendingCode(false);
        return false;
      }
      setStep('verify');
      const nextAvailableAt = Date.now() + RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    } finally {
      setIsSendingCode(false);
    }
  }, []);

  const sendCodeForDisable = useCallback(async (password: string) => {
    setIsSendingCode(true);
    try {
      setStoredPassword(password);
      const sendOtpResponse = await authClient.twoFactor.sendOtp();
      if (sendOtpResponse.error) {
        handleApiError(sendOtpResponse.error);
        setStoredPassword(null);
        setIsSendingCode(false);
        return false;
      }
      setStep('verify');
      const nextAvailableAt = Date.now() + RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
      return true;
    } catch (error) {
      handleApiError(error);
      setStoredPassword(null);
      return false;
    } finally {
      setIsSendingCode(false);
    }
  }, []);

  const onResend = useCallback(async () => {
    setIsSendingCode(true);
    try {
      const response = await authClient.twoFactor.sendOtp();
      if (response.error) {
        handleApiError(response.error);
        return;
      }
      const nextAvailableAt = Date.now() + RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsSendingCode(false);
    }
  }, []);

  const verifyEnableOtp = useCallback(
    async (otp: string) => {
      setIsVerifying(true);
      try {
        const response = await authClient.twoFactor.verifyOtp({
          code: otp
        });
        if (response.error) {
          setIsVerifying(false);
          return handleFormApiError(response.error, {
            code: 'code',
            otp: 'code'
          });
        }
        toast.success(t('settings.twoFactor.enableDialog.success'));
        await queryClient.invalidateQueries({
          queryKey: api.auth.keys.getSession
        });
        onClose();
      } catch (error) {
        setIsVerifying(false);
        return handleFormApiError(error, { code: 'code', otp: 'code' });
      }
    },
    [onClose, queryClient, t]
  );

  const verifyDisableOtp = useCallback(
    async (otp: string) => {
      setIsVerifying(true);
      try {
        const verifyResponse = await authClient.twoFactor.verifyOtp({
          code: otp
        });
        if (verifyResponse.error) {
          setIsVerifying(false);
          return handleFormApiError(verifyResponse.error, {
            code: 'code',
            otp: 'code'
          });
        }
        if (!storedPassword) {
          setIsVerifying(false);
          return;
        }
        const disableResponse = await authClient.twoFactor.disable({
          password: storedPassword
        });
        if (disableResponse.error) {
          setIsVerifying(false);
          return handleFormApiError(disableResponse.error, {
            code: 'code',
            otp: 'code'
          });
        }
        toast.success(t('settings.twoFactor.disableDialog.success'));
        await queryClient.invalidateQueries({
          queryKey: api.auth.keys.getSession
        });
        onClose();
      } catch (error) {
        setIsVerifying(false);
        return handleFormApiError(error, { code: 'code', otp: 'code' });
      }
    },
    [onClose, queryClient, storedPassword, t]
  );

  const handleClose = useCallback(() => {
    if (isSendingCode || isVerifying) {
      return;
    }
    onClose();
  }, [isSendingCode, isVerifying, onClose]);

  return {
    otpForm,
    passwordForm,
    step,
    isSendingCode,
    isVerifying,
    isOtpComplete,
    isResendCooldownActive,
    resendAvailableAt,
    inputRef,
    passwordInputRef,
    otpLength: TWO_FACTOR_OTP_LENGTH,
    onResend,
    handleClose
  };
}
