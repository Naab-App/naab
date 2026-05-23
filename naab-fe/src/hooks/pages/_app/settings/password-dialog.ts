import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation } from '@/lib/convex/hooks';
import { getErrorCode, getErrorMessage, handleError } from '@/lib/errors';
import type { PasswordDialogFormSchema } from '@/schemas/pages/_app/settings/password-dialog';
import { createPasswordDialogFormSchema } from '@/schemas/pages/_app/settings/password-dialog';
import {
  EMAIL_OTP_LENGTH,
  type VerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import { zodResolver } from '@hookform/resolvers/zod';
import { ERROR_CODES } from '@naab/shared/errors';
import { useAction } from 'convex/react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';
import { useGuardedDialogClose } from '@/hooks/common/guarded-dialog-close';
import { usePersistedOtpResendCooldown } from '@/hooks/common/persisted-otp-resend-cooldown';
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

type PasswordDialogStep = 'password' | 'verify';

function isOtpStepError(error: unknown) {
  return getErrorCode(error) === ERROR_CODES.INVALID_VERIFICATION_CODE;
}

function setCurrentPasswordInvalidError(
  passwordForm: ReturnType<typeof useForm<PasswordDialogFormSchema>>,
  t: ReturnType<typeof useTranslation>['t']
) {
  passwordForm.setError('currentPassword', {
    type: 'manual',
    message: t('settings.password.validation.currentPasswordInvalid')
  });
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
  const {
    activatePersistedCooldownIfActive,
    clearResendCooldown,
    isResendCooldownActive,
    markResendSent,
    resendAvailableAt,
    resendCooldownSecondsRemaining,
    syncFromPersisted
  } = usePersistedOtpResendCooldown({
    flow: SETTINGS_PASSWORD_OTP_FLOW,
    email
  });
  const [step, setStep] = useState<PasswordDialogStep>('password');
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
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
  const isOtpComplete = code.length === EMAIL_OTP_LENGTH;
  const isBusy = isSendingCode || isSubmittingPassword;

  useEffect(() => {
    if (!otpErrorMessage || code.length === 0) {
      return;
    }

    setOtpErrorMessage(null);
    otpForm.clearErrors('code');
  }, [code.length, otpErrorMessage, otpForm]);

  const resetOtpStep = useCallback(() => {
    otpForm.reset({ code: '' });
    setOtpErrorMessage(null);
  }, [otpForm]);

  const sendOtp = useCallback(async () => {
    if (!email) {
      return false;
    }
    setIsSendingCode(true);
    try {
      await requestPasswordChangeOtp({
        currentPassword: currentPasswordRef.current
      });
      markResendSent();
      setOtpErrorMessage(null);

      return true;
    } catch (error) {
      const code = getErrorCode(error);
      if (
        hasPassword &&
        (code === ERROR_CODES.INVALID_CREDENTIALS ||
          code === ERROR_CODES.PASSWORD_REQUIRED)
      ) {
        setCurrentPasswordInvalidError(passwordForm, t);

        return false;
      }

      handleError(error);

      return false;
    } finally {
      setIsSendingCode(false);
    }
  }, [email, hasPassword, markResendSent, passwordForm, requestPasswordChangeOtp, t]);

  useEffect(() => {
    if (!dialogOpenState.isOpen) {
      return;
    }

    setStep('password');
    resetOtpStep();
    passwordForm.reset({
      currentPassword: '',
      password: '',
      confirmPassword: ''
    });
    syncFromPersisted();
    pendingPasswordRef.current = null;
    currentPasswordRef.current = '';
    setIsSendingCode(false);
    setIsSubmittingPassword(false);
  }, [dialogOpenState.isOpen, passwordForm, resetOtpStep, syncFromPersisted]);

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
    if (activatePersistedCooldownIfActive()) {
      resetOtpStep();
      setStep('verify');

      return;
    }
    const sent = await sendOtp();
    if (sent) {
      resetOtpStep();
      setStep('verify');
    }
  }, [activatePersistedCooldownIfActive, resetOtpStep, sendOtp]);

  const onPasswordSubmit = passwordForm.handleSubmit(async (values) => {
    setIsSendingCode(true);
    try {
      pendingPasswordRef.current = values.password;
      currentPasswordRef.current = values.currentPassword ?? '';
      await proceedToOtpStep();
    } catch (error) {
      if (hasPassword) {
        setCurrentPasswordInvalidError(passwordForm, t);

        return;
      }
      handleError(error, { form: passwordForm, mode: 'form' });
    } finally {
      setIsSendingCode(false);
    }
  });

  const goBackToPassword = useCallback(() => {
    if (isBusy) {
      return;
    }
    resetOtpStep();
    setStep('password');
  }, [isBusy, resetOtpStep]);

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
        clearResendCooldown();
        dialogOpenState.closeDialog();
      } catch (error) {
        if (isOtpStepError(error)) {
          const message = getErrorMessage(error);
          hapticTap('medium');
          otpForm.clearErrors('code');
          otpForm.reset({ code: '' });
          setOtpErrorMessage(message);

          return;
        }
        handleError(error, { form: passwordForm, mode: 'form' });
        setStep('password');
        pendingPasswordRef.current = null;
      } finally {
        setIsSubmittingPassword(false);
      }
    },
    [
      clearResendCooldown,
      confirmPasswordChange,
      dialogOpenState.closeDialog,
      email,
      hasPassword,
      otpForm,
      passwordForm,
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

  const handleClose = useGuardedDialogClose(dialogOpenState.closeDialog, isBusy);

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
