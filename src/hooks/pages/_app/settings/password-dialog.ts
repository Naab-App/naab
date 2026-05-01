import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  OTP_RESEND_COOLDOWN_MS,
  clearOtpResendCooldown,
  persistOtpResendNotBefore,
  readPersistedOtpResendNotBefore
} from '@/lib/auth/otp-resend-cooldown';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';
import { syncFreshAuthSession } from '@/lib/convex/auth-session';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { getAppError, handleAppError, handleFormAppError } from '@/lib/errors';
import type { PasswordDialogFormSchema } from '@/schemas/pages/_app/settings/password-dialog';
import { createPasswordDialogFormSchema } from '@/schemas/pages/_app/settings/password-dialog';
import {
  EMAIL_OTP_LENGTH,
  type VerifyOtpFormSchema,
  createVerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

const SETTINGS_PASSWORD_OTP_FLOW = 'settings-password-change' as const;

interface PasswordDialogPropsHook {
  email: string;
  hasPassword: boolean;
}

export type PasswordDialogStep = 'password' | 'verify';

function isOtpStepError(error: unknown) {
  const appError = getAppError(error);
  const code = appError.getCode();
  const message = appError.message.toUpperCase();

  return (
    code === 'OTP_INVALID' ||
    code === 'OTP_EXPIRED' ||
    code === 'INVALID_OTP' ||
    message === 'OTP_INVALID' ||
    message === 'OTP_EXPIRED' ||
    message === 'INVALID_OTP' ||
    message === 'INVALID CODE'
  );
}

export function usePasswordDialog(props: PasswordDialogPropsHook) {
  const { t } = useTranslation();
  const email = props.email;
  const hasPassword = props.hasPassword;
  const { signIn } = authHooks.useAuthActions();
  const dialogOpenState = useDialogOpenState();
  const [step, setStep] = useState<PasswordDialogStep>('password');
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
  const [resendAvailableAt, setResendAvailableAt] = useState<Date | null>(null);
  const pendingPasswordRef = useRef<string | null>(null);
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
  const isBusy = isSendingCode || isSubmittingPassword;
  const isResendCooldownActive = !!resendAvailableAt;

  const sendOtp = useCallback(async () => {
    if (!email) {
      return false;
    }
    setIsSendingCode(true);
    try {
      await signIn('password', {
        email,
        flow: 'reset'
      });
      const nextAvailableAt = Date.now() + OTP_RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
      persistOtpResendNotBefore(
        SETTINGS_PASSWORD_OTP_FLOW,
        email,
        nextAvailableAt
      );

      return true;
    } catch (error) {
      handleAppError(error);

      return false;
    } finally {
      setIsSendingCode(false);
    }
  }, [email]);

  useEffect(() => {
    if (!dialogOpenState.isOpen) {
      return;
    }

    setStep('password');
    otpForm.reset({ code: '' });
    passwordForm.reset({ password: '', confirmPassword: '' });
    const notBefore = readPersistedOtpResendNotBefore(
      SETTINGS_PASSWORD_OTP_FLOW,
      email
    );
    if (notBefore !== null && notBefore > Date.now()) {
      setResendAvailableAt(new Date(notBefore));
    } else {
      if (notBefore !== null && notBefore <= Date.now()) {
        clearOtpResendCooldown(SETTINGS_PASSWORD_OTP_FLOW, email);
      }
      setResendAvailableAt(null);
    }
    pendingPasswordRef.current = null;
    setIsSendingCode(false);
    setIsSubmittingPassword(false);
  }, [dialogOpenState.isOpen, otpForm, passwordForm, email]);

  useEffect(() => {
    if (!resendAvailableAt) {
      return;
    }
    const msRemaining = resendAvailableAt.getTime() - Date.now();
    if (msRemaining <= 0) {
      setResendAvailableAt(null);
      clearOtpResendCooldown(SETTINGS_PASSWORD_OTP_FLOW, email);

      return;
    }
    const timeoutId = window.setTimeout(() => {
      setResendAvailableAt(null);
      clearOtpResendCooldown(SETTINGS_PASSWORD_OTP_FLOW, email);
    }, msRemaining + 1000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [resendAvailableAt, email]);

  useEffect(() => {
    if (isSendingCode || step !== 'verify' || !canAutoFocus()) {
      return;
    }
    const handleClick = () => {
      otpInputRef.current?.focus();
    };
    document.addEventListener('click', handleClick);

    return () => {
      document.removeEventListener('click', handleClick);
    };
  }, [isSendingCode, step]);

  const proceedToOtpStep = useCallback(async () => {
    const notBefore = readPersistedOtpResendNotBefore(
      SETTINGS_PASSWORD_OTP_FLOW,
      email
    );
    if (notBefore !== null && notBefore > Date.now()) {
      setResendAvailableAt(new Date(notBefore));
      otpForm.reset({ code: '' });
      setStep('verify');

      return;
    }
    const sent = await sendOtp();
    if (sent) {
      otpForm.reset({ code: '' });
      setStep('verify');
    }
  }, [sendOtp, otpForm, email]);

  const onPasswordSubmit = passwordForm.handleSubmit(async (values) => {
    pendingPasswordRef.current = values.password;
    await proceedToOtpStep();
  });

  const goBackToPassword = useCallback(() => {
    if (isBusy) {
      return;
    }
    otpForm.reset({ code: '' });
    setStep('password');
  }, [isBusy, otpForm]);

  const submitWithOtp = useCallback(
    async (otp: string) => {
      const pendingPassword = pendingPasswordRef.current;
      if (!email || !pendingPassword) {
        return;
      }
      setIsSubmittingPassword(true);
      try {
        const result = await signIn('password', {
          flow: 'reset-verification',
          email,
          code: otp,
          newPassword: pendingPassword
        });
        if (!result.signingIn) {
          handleFormAppError(
            new Error('Password update did not complete'),
            passwordForm
          );
          setStep('password');
          pendingPasswordRef.current = null;

          return;
        }
        toast.success(
          t(
            hasPassword
              ? 'settings.password.changeDialog.success'
              : 'settings.password.setDialog.success'
          )
        );
        await syncFreshAuthSession();
        clearOtpResendCooldown(SETTINGS_PASSWORD_OTP_FLOW, email);
        setResendAvailableAt(null);
        dialogOpenState.closeDialog();
      } catch (error) {
        if (isOtpStepError(error)) {
          otpForm.setValue('code', '');
          handleFormAppError(error, otpForm, {
            code: 'code',
            otp: 'code'
          });

          return;
        }
        handleFormAppError(error, passwordForm);
        setStep('password');
        pendingPasswordRef.current = null;
      } finally {
        setIsSubmittingPassword(false);
      }
    },
    [
      dialogOpenState.closeDialog,
      email,
      hasPassword,
      otpForm,
      passwordForm,
      signIn,
      t
    ]
  );

  const onOtpSubmit = otpForm.handleSubmit(async (values) => {
    await submitWithOtp(values.code);
  });

  const onResend = useCallback(async () => {
    await sendOtp();
  }, [sendOtp]);

  const handleClose = useCallback(() => {
    if (isBusy) {
      return;
    }
    dialogOpenState.closeDialog();
  }, [dialogOpenState.closeDialog, isBusy]);

  return {
    ...dialogOpenState,
    step,
    otpForm,
    passwordForm,
    otpInputRef,
    passwordInputRef,
    isSendingCode,
    isSubmittingPassword,
    isOtpComplete,
    otpLength: EMAIL_OTP_LENGTH,
    isResendCooldownActive,
    resendAvailableAt,
    onOtpSubmit,
    onPasswordSubmit,
    onResend,
    goBackToPassword,
    handleClose
  };
}
