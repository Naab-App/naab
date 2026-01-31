import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { authKeys } from '@/api/auth';
import { authClient } from '@/lib/auth-client';
import {
  type TwoFactorPasswordFormSchema,
  createTwoFactorPasswordFormSchema
} from '@/schemas/pages/_app/settings';
import {
  TWO_FACTOR_OTP_LENGTH,
  type VerifyOtpFormSchema,
  createVerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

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
  const otpForm = useForm<VerifyOtpFormSchema>({
    defaultValues: { code: '' },
    resolver: zodResolver(otpFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const passwordForm = useForm<TwoFactorPasswordFormSchema>({
    defaultValues: { password: '' },
    resolver: zodResolver(passwordFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const code = useWatch({ control: otpForm.control, name: 'code' }) ?? '';
  const isOtpComplete = code.length === TWO_FACTOR_OTP_LENGTH;
  const isResendCooldownActive = Boolean(resendAvailableAt);
  useEffect(() => {
    if (!isOpen) {
      setStep('password');
      otpForm.reset({ code: '' });
      passwordForm.reset({ password: '' });
      setResendAvailableAt(null);
      setStoredPassword(null);
      setIsSendingCode(false);
      setIsVerifying(false);
    }
  }, [isOpen, otpForm, passwordForm]);

  useEffect(() => {
    if (step === 'password') {
      const timeoutId = setTimeout(() => {
        passwordInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timeoutId);
    }
  }, [step]);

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
  const sendCodeForEnable = useCallback(
    async (password: string) => {
      setIsSendingCode(true);
      try {
        const enableResponse = await authClient.twoFactor.enable({
          password
        });
        if (enableResponse.error) {
          handleFormApiError(enableResponse.error, passwordForm);
          setIsSendingCode(false);
          return false;
        }
        const sendOtpResponse = await authClient.twoFactor.sendOtp();
        if (sendOtpResponse.error) {
          handleApiError(sendOtpResponse.error, {
            endpoint: '/api/auth/two-factor/send-otp'
          });
          setIsSendingCode(false);
          return false;
        }
        setStep('verify');
        const nextAvailableAt = Date.now() + RESEND_COOLDOWN_MS;
        setResendAvailableAt(new Date(nextAvailableAt));
        return true;
      } catch (error) {
        handleApiError(error, {
          endpoint: '/api/auth/two-factor/enable'
        });
        return false;
      } finally {
        setIsSendingCode(false);
      }
    },
    [passwordForm]
  );
  const sendCodeForDisable = useCallback(
    async (password: string) => {
      setIsSendingCode(true);
      try {
        setStoredPassword(password);
        const sendOtpResponse = await authClient.twoFactor.sendOtp();
        if (sendOtpResponse.error) {
          handleApiError(sendOtpResponse.error, {
            endpoint: '/api/auth/two-factor/send-otp'
          });
          setStoredPassword(null);
          setIsSendingCode(false);
          return false;
        }
        setStep('verify');
        const nextAvailableAt = Date.now() + RESEND_COOLDOWN_MS;
        setResendAvailableAt(new Date(nextAvailableAt));
        return true;
      } catch (error) {
        handleApiError(error, {
          endpoint: '/api/auth/two-factor/send-otp'
        });
        setStoredPassword(null);
        return false;
      } finally {
        setIsSendingCode(false);
      }
    },
    []
  );
  const onPasswordSubmit = passwordForm.handleSubmit(async (values) => {
    if (isEnabled) {
      await sendCodeForDisable(values.password);
    } else {
      await sendCodeForEnable(values.password);
    }
  });
  const onResend = useCallback(async () => {
    setIsSendingCode(true);
    try {
      const response = await authClient.twoFactor.sendOtp();
      if (response.error) {
        handleApiError(response.error, {
          endpoint: '/api/auth/two-factor/send-otp'
        });
        return;
      }
      const nextAvailableAt = Date.now() + RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
    } catch (error) {
      handleApiError(error, {
        endpoint: '/api/auth/two-factor/send-otp'
      });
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
          handleFormApiError(response.error, otpForm, {
            code: 'code',
            otp: 'code'
          });
          setIsVerifying(false);
          return;
        }
        toast.success(t('settings.twoFactor.enableDialog.success'));
        await queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        onClose();
      } catch (error) {
        handleFormApiError(error, otpForm, { code: 'code', otp: 'code' });
        setIsVerifying(false);
      }
    },
    [onClose, otpForm, queryClient, t]
  );
  const verifyDisableOtp = useCallback(
    async (otp: string) => {
      setIsVerifying(true);
      try {
        const verifyResponse = await authClient.twoFactor.verifyOtp({
          code: otp
        });
        if (verifyResponse.error) {
          handleFormApiError(verifyResponse.error, otpForm, {
            code: 'code',
            otp: 'code'
          });
          setIsVerifying(false);
          return;
        }
        if (!storedPassword) {
          setIsVerifying(false);
          return;
        }
        const disableResponse = await authClient.twoFactor.disable({
          password: storedPassword
        });
        if (disableResponse.error) {
          handleFormApiError(disableResponse.error, otpForm, {
            code: 'code',
            otp: 'code'
          });
          setIsVerifying(false);
          return;
        }
        toast.success(t('settings.twoFactor.disableDialog.success'));
        await queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        onClose();
      } catch (error) {
        handleFormApiError(error, otpForm, { code: 'code', otp: 'code' });
        setIsVerifying(false);
      }
    },
    [onClose, otpForm, queryClient, storedPassword, t]
  );
  const onOtpSubmit = otpForm.handleSubmit(async (values) => {
    if (isEnabled) {
      await verifyDisableOtp(values.code);
    } else {
      await verifyEnableOtp(values.code);
    }
  });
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
    onPasswordSubmit,
    onResend,
    onOtpSubmit,
    handleClose
  };
}
