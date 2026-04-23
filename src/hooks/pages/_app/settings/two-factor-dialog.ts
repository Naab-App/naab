import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { TwoFactorPasswordFormSchema } from '@/schemas/pages/_app/settings/two-factor-dialog';
import { createTwoFactorPasswordFormSchema } from '@/schemas/pages/_app/settings/two-factor-dialog';
import {
  TWO_FACTOR_OTP_LENGTH,
  type VerifyOtpFormSchema,
  createVerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

interface UseTwoFactorDialogOptions {
  email: string;
  isEnabled: boolean;
}

export type TwoFactorDialogStep = 'password' | 'verify';

export function useTwoFactorDialog(options: UseTwoFactorDialogOptions) {
  const { isEnabled } = options;
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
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
  const [, setStoredPassword] = useState<string | null>(null);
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
    if (!isOpen) return;

    setStep('password');
    otpForm.reset({ code: '' });
    passwordForm.reset({ password: '' });
    setResendAvailableAt(null);
    setStoredPassword(null);
    setIsSendingCode(false);
    setIsVerifying(false);
  }, [isOpen, otpForm, passwordForm]);

  useEffect(() => {
    if (step !== 'password') {
      return;
    }

    if (!canAutoFocus()) {
      return;
    }

    const timeoutId = setTimeout(() => {
      passwordInputRef.current?.focus();
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [step]);

  useEffect(() => {
    if (isVerifying || step !== 'verify') {
      return;
    }

    if (!canAutoFocus()) {
      return;
    }

    const handleClick = () => {
      inputRef.current?.focus();
    };
    document.addEventListener('click', handleClick);

    return () => {
      document.removeEventListener('click', handleClick);
    };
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

  const openDialog = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const sendCodeForEnable = useCallback(
    async (_password: string) => {
      void _password;
      setIsSendingCode(true);
      try {
        toast.error(t('settings.twoFactor.unavailable'));

        return false;
      } finally {
        setIsSendingCode(false);
      }
    },
    [t]
  );
  const sendCodeForDisable = useCallback(
    async (password: string) => {
      void password;
      setIsSendingCode(true);
      try {
        toast.error(t('settings.twoFactor.unavailable'));

        return false;
      } finally {
        setIsSendingCode(false);
      }
    },
    [t]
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
      toast.error(t('settings.twoFactor.unavailable'));
    } finally {
      setIsSendingCode(false);
    }
  }, [t]);
  const verifyEnableOtp = useCallback(
    async (otp: string) => {
      void otp;
      setIsVerifying(true);
      try {
        toast.error(t('settings.twoFactor.unavailable'));
      } finally {
        setIsVerifying(false);
      }
    },
    [t]
  );
  const verifyDisableOtp = useCallback(
    async (otp: string) => {
      void otp;
      setIsVerifying(true);
      try {
        toast.error(t('settings.twoFactor.unavailable'));
      } finally {
        setIsVerifying(false);
      }
    },
    [t]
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
    closeDialog();
  }, [closeDialog, isSendingCode, isVerifying]);

  return {
    isOpen,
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
    openDialog,
    closeDialog,
    onPasswordSubmit,
    onResend,
    onOtpSubmit,
    handleClose
  };
}
