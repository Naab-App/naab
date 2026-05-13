import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import {
  OTP_RESEND_COOLDOWN_MS,
  clearOtpResendCooldown,
  persistOtpResendNotBefore,
  readPersistedOtpResendNotBefore
} from '@/lib/auth/otp-resend-cooldown';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation } from '@/lib/convex/hooks';
import {
  getAppError,
  getAppErrorMessage,
  handleAppError,
  handleFormAppError
} from '@/lib/errors';
import type { PasswordDialogFormSchema } from '@/schemas/pages/_app/settings/password-dialog';
import { createPasswordDialogFormSchema } from '@/schemas/pages/_app/settings/password-dialog';
import {
  EMAIL_OTP_LENGTH,
  type VerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAction } from 'convex/react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';
import { useOtpResendCooldownSeconds } from '@/hooks/common/otp-resend-cooldown-seconds';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';
import { hapticTap } from '@/utils/common/haptics';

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
    code === 'INVALID_VERIFICATION_CODE' ||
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
  const requestPasswordChangeOtp = useAction(
    convexApi.users.requestPasswordChangeOtp
  );
  const confirmPasswordChange = useMutation(
    convexApi.users.confirmPasswordChange
  );
  const dialogOpenState = useDialogOpenState();
  const [step, setStep] = useState<PasswordDialogStep>('password');
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
  const [resendAvailableAt, setResendAvailableAt] = useState<Date | null>(null);
  const [otpErrorMessage, setOtpErrorMessage] = useState<string | null>(null);
  const pendingPasswordRef = useRef<string | null>(null);
  const currentPasswordRef = useRef<string>('');
  const otpInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const passwordFormSchema = useMemo(
    () => createPasswordDialogFormSchema(t, hasPassword),
    [hasPassword, t]
  );

  const otpForm = useForm<VerifyOtpFormSchema>({
    defaultValues: { code: '' }
  });
  const passwordForm = useForm<PasswordDialogFormSchema>({
    defaultValues: { currentPassword: '', password: '', confirmPassword: '' },
    resolver: zodResolver(passwordFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const code = useWatch({ control: otpForm.control, name: 'code' }) ?? '';
  const resendCooldownSecondsRemaining =
    useOtpResendCooldownSeconds(resendAvailableAt);
  const isOtpComplete = code.length === EMAIL_OTP_LENGTH;
  const isBusy = isSendingCode || isSubmittingPassword;
  const isResendCooldownActive = !!resendAvailableAt;

  useEffect(() => {
    if (!otpErrorMessage || code.length === 0) {
      return;
    }

    setOtpErrorMessage(null);
    otpForm.clearErrors('code');
  }, [code.length, otpErrorMessage, otpForm]);

  const sendOtp = useCallback(async () => {
    if (!email) {
      return false;
    }
    setIsSendingCode(true);
    try {
      await requestPasswordChangeOtp({
        currentPassword: currentPasswordRef.current
      });
      const nextAvailableAt = Date.now() + OTP_RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
      persistOtpResendNotBefore(
        SETTINGS_PASSWORD_OTP_FLOW,
        email,
        nextAvailableAt
      );
      setOtpErrorMessage(null);

      return true;
    } catch (error) {
      const appError = getAppError(error);
      const code = appError.getCode();
      if (
        hasPassword &&
        (code === 'INVALID_CREDENTIALS' || code === 'PASSWORD_REQUIRED')
      ) {
        passwordForm.setError('currentPassword', {
          type: 'manual',
          message: t('settings.password.validation.currentPasswordInvalid')
        });

        return false;
      }

      handleAppError(error);

      return false;
    } finally {
      setIsSendingCode(false);
    }
  }, [email, hasPassword, passwordForm, requestPasswordChangeOtp, t]);

  useEffect(() => {
    if (!dialogOpenState.isOpen) {
      return;
    }

    setStep('password');
    otpForm.reset({ code: '' });
    setOtpErrorMessage(null);
    passwordForm.reset({
      currentPassword: '',
      password: '',
      confirmPassword: ''
    });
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
    currentPasswordRef.current = '';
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
    }, msRemaining);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [resendAvailableAt, email]);

  useEffect(() => {
    if (isSendingCode || !resolveAutoFocus(step === 'verify')) {
      return;
    }
    const handleClick = () => {
      focusAutoFocusTarget(otpInputRef.current);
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
      setOtpErrorMessage(null);
      setStep('verify');

      return;
    }
    const sent = await sendOtp();
    if (sent) {
      otpForm.reset({ code: '' });
      setOtpErrorMessage(null);
      setStep('verify');
    }
  }, [sendOtp, otpForm, email]);

  const onPasswordSubmit = passwordForm.handleSubmit(async (values) => {
    setIsSendingCode(true);
    try {
      pendingPasswordRef.current = values.password;
      currentPasswordRef.current = values.currentPassword ?? '';
      await proceedToOtpStep();
    } catch (error) {
      if (hasPassword) {
        passwordForm.setError('currentPassword', {
          type: 'manual',
          message: t('settings.password.validation.currentPasswordInvalid')
        });

        return;
      }
      handleFormAppError(error, passwordForm);
    } finally {
      setIsSendingCode(false);
    }
  });

  const goBackToPassword = useCallback(() => {
    if (isBusy) {
      return;
    }
    otpForm.reset({ code: '' });
    setOtpErrorMessage(null);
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
        await confirmPasswordChange({
          code: otp,
          newPassword: pendingPassword
        });
        toast.success(
          t(
            hasPassword
              ? 'settings.password.changeDialog.success'
              : 'settings.password.setDialog.success'
          )
        );
        clearOtpResendCooldown(SETTINGS_PASSWORD_OTP_FLOW, email);
        setResendAvailableAt(null);
        dialogOpenState.closeDialog();
      } catch (error) {
        if (isOtpStepError(error)) {
          const message = getAppErrorMessage(error);
          hapticTap('medium');
          otpForm.clearErrors('code');
          otpForm.reset({ code: '' });
          setOtpErrorMessage(message);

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
      confirmPasswordChange,
      t
    ]
  );

  const onOtpSubmit = useCallback(
    async (event?: FormEvent) => {
      event?.preventDefault();
      const code = otpForm.getValues('code') ?? '';
      if (code.length !== EMAIL_OTP_LENGTH) {
        hapticTap('medium');
        otpForm.clearErrors('code');
        otpForm.reset({ code: '' });
        setOtpErrorMessage(t('verifyOtp.validation.codeLength'));

        return;
      }

      await submitWithOtp(code);
    },
    [otpForm, submitWithOtp, t]
  );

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
    otpErrorMessage,
    otpInputRef,
    passwordInputRef,
    isSendingCode,
    isSubmittingPassword,
    isOtpComplete,
    otpLength: EMAIL_OTP_LENGTH,
    isResendCooldownActive,
    resendAvailableAt,
    resendCooldownSecondsRemaining,
    onOtpSubmit,
    onPasswordSubmit,
    onResend,
    goBackToPassword,
    handleClose
  };
}
