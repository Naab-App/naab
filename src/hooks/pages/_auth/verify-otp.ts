import {
  type ChangeEvent,
  type FormEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import {
  OTP_RESEND_COOLDOWN_MS,
  clearOtpResendCooldown,
  getOtpResendFlowFromVerifyOtpType,
  persistOtpResendNotBefore,
  resolveInitialResendAvailableAt
} from '@/lib/auth/otp-resend-cooldown';
import { waitForAuthenticatedConvexAuthSession } from '@/lib/convex/auth-session';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { ERROR_CODES, handleConvexError } from '@/lib/errors';
import {
  EMAIL_OTP_LENGTH,
  type VerifyOtpFormSchema,
  createVerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import { zodResolver } from '@hookform/resolvers/zod';
import { type UseHotkeyOptions, useHotkey } from '@tanstack/react-hotkeys';
import { useRouter, useSearch } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/verify-otp';
import {
  isOtpSlotReachable,
  resolveOtpBackspaceChange
} from '@/hooks/pages/_auth/verify-otp-keyboard';
import { hapticTap } from '@/utils/common/haptics';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex-setup-entry';

const CONVEX_MODE_OVERRIDES = {
  [ERROR_CODES.INVALID_VERIFICATION_CODE]: 'toast' as const
};
const CONVEX_AUTH_INVALID_CODE_MESSAGE = 'Could not verify code';

export type VerifyOtpHook = ReturnType<typeof useVerifyOtp>;

interface ReplaceOtpDigitOptions {
  otpSlots: string[];
  digit: string;
  index: number;
  otpLength: number;
}

interface VerifyOtpKeyboardHotkeysProps {
  enabled: boolean;
  onDigit: (event: KeyboardEvent) => void;
  onDeleteBackward: (event: KeyboardEvent) => void;
  onMoveBackward: (event: KeyboardEvent) => void;
  onMoveForward: (event: KeyboardEvent) => void;
}

function getOtpSlots(code: string, otpLength: number): string[] {
  return Array.from({ length: otpLength }, (_, index) => code[index] ?? '');
}

function replaceOtpDigit(options: ReplaceOtpDigitOptions): string[] {
  const nextSlots = options.otpSlots.slice(0, options.otpLength);
  nextSlots[options.index] = options.digit;

  return nextSlots;
}

function sanitizeOtpCode(value: string, otpLength: number): string {
  return value.replace(/\D/g, '').slice(0, otpLength);
}

function isDigitKey(key: string): boolean {
  return /^[0-9]$/.test(key);
}

function isConvexAuthInvalidVerificationCode(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const message = (error as { message?: unknown }).message;

  return (
    typeof message === 'string' &&
    message.includes(CONVEX_AUTH_INVALID_CODE_MESSAGE)
  );
}

function getOtpCode(otpSlots: string[]): string {
  return otpSlots.join('');
}

function getFirstEmptyOtpIndex(otpSlots: string[]): number | null {
  const emptyIndex = otpSlots.findIndex((slot) => !slot);

  return emptyIndex === -1 ? null : emptyIndex;
}

function getNextActiveOtpIndex(options: {
  currentIndex: number;
  nextOtpSlots: string[];
  otpLength: number;
}): number {
  const nextIndex = Math.min(options.currentIndex + 1, options.otpLength - 1);
  const firstEmptyIndex = getFirstEmptyOtpIndex(options.nextOtpSlots);

  if (
    firstEmptyIndex !== null &&
    options.currentIndex === options.otpLength - 1
  ) {
    return firstEmptyIndex;
  }

  return nextIndex;
}

function getResendCooldownSecondsRemaining(
  resendAvailableAt: Date | null
): number {
  if (!resendAvailableAt) {
    return 0;
  }
  const msRemaining = resendAvailableAt.getTime() - Date.now();

  return Math.max(0, Math.ceil(msRemaining / 1000));
}

function useVerifyOtpKeyboardHotkeys(props: VerifyOtpKeyboardHotkeysProps) {
  const options = useMemo<UseHotkeyOptions>(
    () => ({
      enabled: props.enabled,
      ignoreInputs: false,
      preventDefault: false,
      stopPropagation: false,
      conflictBehavior: 'allow'
    }),
    [props.enabled]
  );

  useHotkey('0', props.onDigit, options);
  useHotkey('1', props.onDigit, options);
  useHotkey('2', props.onDigit, options);
  useHotkey('3', props.onDigit, options);
  useHotkey('4', props.onDigit, options);
  useHotkey('5', props.onDigit, options);
  useHotkey('6', props.onDigit, options);
  useHotkey('7', props.onDigit, options);
  useHotkey('8', props.onDigit, options);
  useHotkey('9', props.onDigit, options);
  useHotkey('Backspace', props.onDeleteBackward, options);
  useHotkey('ArrowLeft', props.onMoveBackward, options);
  useHotkey('ArrowRight', props.onMoveForward, options);
}

export function useVerifyOtp() {
  const { t } = useTranslation();
  const router = useRouter();
  const { signIn } = authHooks.useAuthActions();
  const { email, type } = useSearch({ from: '/_auth/verify-otp' });
  const isResetPasswordFlow = type === 'reset-password';
  const isEmailVerificationFlow = type === 'email-verification';
  const otpLength = EMAIL_OTP_LENGTH;
  const formSchema = useMemo(
    () => createVerifyOtpFormSchema(t, otpLength),
    [t, otpLength]
  );
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendAvailableAt, setResendAvailableAt] = useState<Date | null>(() =>
    resolveInitialResendAvailableAt(type, email)
  );
  const [resendCooldownSecondsRemaining, setResendCooldownSecondsRemaining] =
    useState(() => getResendCooldownSecondsRemaining(resendAvailableAt));
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastSubmittedOtpRef = useRef<string | null>(null);
  const [activeOtpIndex, setActiveOtpIndex] = useState(0);
  const [otpSlots, setOtpSlots] = useState(() =>
    getOtpSlots(FORM_DEFAULT_VALUES.code, otpLength)
  );
  const form = useForm<VerifyOtpFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const code = getOtpCode(otpSlots);
  const isOtpComplete = otpSlots.every((slot) => !!slot);
  const clearRejectedOtpCode = useCallback(() => {
    lastSubmittedOtpRef.current = null;
    form.reset(FORM_DEFAULT_VALUES);
    setOtpSlots(getOtpSlots(FORM_DEFAULT_VALUES.code, otpLength));
    setActiveOtpIndex(0);
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(0, 0);
    });
  }, [form, otpLength]);

  useEffect(() => {
    setActiveOtpIndex((currentIndex) => {
      return Math.min(currentIndex, otpLength - 1);
    });
  }, [otpLength]);
  useEffect(() => {
    setResendAvailableAt(resolveInitialResendAvailableAt(type, email));
  }, [type, email]);
  useEffect(() => {
    const syncResendCooldownSeconds = () => {
      setResendCooldownSecondsRemaining(
        getResendCooldownSecondsRemaining(resendAvailableAt)
      );
    };

    syncResendCooldownSeconds();
    if (!resendAvailableAt) {
      return;
    }
    const intervalId = window.setInterval(syncResendCooldownSeconds, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [resendAvailableAt]);
  useEffect(() => {
    if (!resendAvailableAt) {
      return;
    }
    const msRemaining = resendAvailableAt.getTime() - Date.now();
    const flow = getOtpResendFlowFromVerifyOtpType(type);
    if (!flow) {
      return;
    }
    const emailForStorage = email ?? null;
    if (!emailForStorage) {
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
  const hasEmail = !!email;
  const canResend =
    hasEmail && (isEmailVerificationFlow || isResetPasswordFlow);
  const isResendCooldownActive = !!resendAvailableAt;
  const verifyOtp = useCallback(
    async (otp: string) => {
      if (!email) {
        handleConvexError(
          new Error('Email address is required for verification')
        );

        return;
      }
      if (isResetPasswordFlow) {
        await router.navigate({
          to: '/set-new-password',
          search: { email, otp },
          replace: true
        });

        return;
      }
      if (!isEmailVerificationFlow) {
        handleConvexError(new Error('Unsupported verification flow'));

        return;
      }
      setIsVerifying(true);
      try {
        const result = await signIn('password', {
          email,
          code: otp,
          flow: 'email-verification'
        });
        if (!result.signingIn) {
          handleConvexError(new Error('Verification did not complete'), {
            form
          });
          setIsVerifying(false);

          return;
        }
        clearOtpResendCooldown('email-verification', email);
        const session = await waitForAuthenticatedConvexAuthSession();
        if (!session.isAuthenticated) {
          throw new Error('Verification did not complete');
        }

        const target = await resolveConvexSetupEntryPath();
        router.navigate({
          to: target,
          replace: true
        });
      } catch (error) {
        if (isConvexAuthInvalidVerificationCode(error)) {
          hapticTap('medium');
          toast.error(t('errors.convex.INVALID_VERIFICATION_CODE'));
          setIsVerifying(false);
          clearRejectedOtpCode();

          return;
        }
        const { code } = handleConvexError(error, {
          form,
          modeOverrides: CONVEX_MODE_OVERRIDES
        });
        setIsVerifying(false);

        if (code === ERROR_CODES.INVALID_VERIFICATION_CODE) {
          hapticTap('medium');
          clearRejectedOtpCode();
        }
      }
    },
    [
      email,
      form,
      isEmailVerificationFlow,
      isResetPasswordFlow,
      clearRejectedOtpCode,
      router,
      signIn,
      t
    ]
  );
  const onSubmit = form.handleSubmit(async (values) => {
    await verifyOtp(values.code);
  });

  useEffect(() => {
    if (!isOtpComplete) {
      lastSubmittedOtpRef.current = null;

      return;
    }
    if (isVerifying || lastSubmittedOtpRef.current === code) {
      return;
    }

    lastSubmittedOtpRef.current = code;
    void onSubmit();
  }, [code, isOtpComplete, isVerifying, onSubmit]);

  const setOtpSlotValues = useCallback(
    (nextOtpSlots: string[]) => {
      const nextSlots = Array.from(
        { length: otpLength },
        (_, index) => nextOtpSlots[index] ?? ''
      );
      const nextCode = getOtpCode(nextSlots);

      form.clearErrors('code');
      form.setValue('code', nextCode, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: form.formState.isSubmitted
      });
      setOtpSlots(nextSlots);
    },
    [form, otpLength]
  );
  const onOtpInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const nextCode = sanitizeOtpCode(event.currentTarget.value, otpLength);
      const nextSlots = getOtpSlots(nextCode, otpLength);
      const firstEmptyIndex = getFirstEmptyOtpIndex(nextSlots);

      setOtpSlotValues(nextSlots);
      setActiveOtpIndex(firstEmptyIndex ?? otpLength - 1);
    },
    [otpLength, setOtpSlotValues]
  );
  const isOtpSlotIndexReachable = useCallback(
    (index: number) =>
      isOtpSlotReachable({
        index,
        otpLength
      }),
    [otpLength]
  );
  const handleOtpSlotClick = useCallback(
    (index: number) => {
      if (isVerifying || !isOtpSlotIndexReachable(index)) {
        return;
      }

      setActiveOtpIndex(index);
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(index, index);
    },
    [isOtpSlotIndexReachable, isVerifying]
  );
  const handleOtpSlotPointerDown = useCallback(
    (event: PointerEvent<HTMLButtonElement>, index: number) => {
      event.preventDefault();
      handleOtpSlotClick(index);
    },
    [handleOtpSlotClick]
  );
  const handleOtpInputBeforeInput = useCallback(
    (event: FormEvent<HTMLInputElement>) => {
      if (
        isVerifying ||
        typeof InputEvent === 'undefined' ||
        !(event.nativeEvent instanceof InputEvent)
      ) {
        return;
      }

      if (event.nativeEvent.inputType === 'deleteContentBackward') {
        const nextOtpChange = resolveOtpBackspaceChange({
          otpSlots,
          cursorIndex: activeOtpIndex,
          otpLength
        });

        if (!nextOtpChange) {
          return;
        }

        event.preventDefault();
        setOtpSlotValues(nextOtpChange.otpSlots);
        setActiveOtpIndex(nextOtpChange.cursorIndex);

        return;
      }

      const digit = event.nativeEvent.data ?? '';

      if (!isDigitKey(digit)) {
        return;
      }

      event.preventDefault();

      const nextOtpSlots = replaceOtpDigit({
        otpSlots,
        digit,
        index: activeOtpIndex,
        otpLength
      });

      setOtpSlotValues(nextOtpSlots);
      setActiveOtpIndex(
        getNextActiveOtpIndex({
          currentIndex: activeOtpIndex,
          nextOtpSlots,
          otpLength
        })
      );
    },
    [activeOtpIndex, isVerifying, otpLength, otpSlots, setOtpSlotValues]
  );
  const handleOtpDigit = useCallback(
    (event: KeyboardEvent) => {
      if (event.isComposing || !isDigitKey(event.key)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const nextOtpSlots = replaceOtpDigit({
        otpSlots,
        digit: event.key,
        index: activeOtpIndex,
        otpLength
      });

      setOtpSlotValues(nextOtpSlots);
      setActiveOtpIndex(
        getNextActiveOtpIndex({
          currentIndex: activeOtpIndex,
          nextOtpSlots,
          otpLength
        })
      );
    },
    [activeOtpIndex, otpLength, otpSlots, setOtpSlotValues]
  );
  const handleOtpDeleteBackward = useCallback(
    (event: KeyboardEvent) => {
      if (event.isComposing) {
        return;
      }

      const nextOtpChange = resolveOtpBackspaceChange({
        otpSlots,
        cursorIndex: activeOtpIndex,
        otpLength
      });

      if (!nextOtpChange) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      setOtpSlotValues(nextOtpChange.otpSlots);
      setActiveOtpIndex(nextOtpChange.cursorIndex);
    },
    [activeOtpIndex, otpLength, otpSlots, setOtpSlotValues]
  );
  const handleOtpMoveBackward = useCallback(
    (event: KeyboardEvent) => {
      if (event.isComposing) {
        return;
      }

      const previousIndex = activeOtpIndex - 1;
      if (previousIndex < 0) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      setActiveOtpIndex(previousIndex);
    },
    [activeOtpIndex]
  );
  const handleOtpMoveForward = useCallback(
    (event: KeyboardEvent) => {
      if (event.isComposing) {
        return;
      }

      const nextIndex = activeOtpIndex + 1;
      if (nextIndex >= otpLength) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      setActiveOtpIndex(nextIndex);
    },
    [activeOtpIndex, otpLength]
  );

  useVerifyOtpKeyboardHotkeys({
    enabled: !isVerifying,
    onDigit: handleOtpDigit,
    onDeleteBackward: handleOtpDeleteBackward,
    onMoveBackward: handleOtpMoveBackward,
    onMoveForward: handleOtpMoveForward
  });

  const onResend = async () => {
    if (!email) {
      return;
    }
    setIsResending(true);
    try {
      if (isResetPasswordFlow) {
        await signIn('password', {
          email,
          flow: 'reset'
        });
      } else if (isEmailVerificationFlow) {
        await signIn('password', {
          email,
          flow: 'email-verification'
        });
      } else {
        return;
      }
      const flow = getOtpResendFlowFromVerifyOtpType(type);
      if (!flow) {
        return;
      }
      const emailForStorage = email ?? null;
      if (!emailForStorage) {
        return;
      }
      const nextAvailableAt = Date.now() + OTP_RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
      persistOtpResendNotBefore(flow, emailForStorage, nextAvailableAt);
    } catch (error) {
      handleConvexError(error);
    } finally {
      setIsResending(false);
    }
  };

  return {
    form,
    onSubmit,
    onOtpInputChange,
    onOtpInputBeforeInput: handleOtpInputBeforeInput,
    onOtpSlotClick: handleOtpSlotClick,
    onOtpSlotPointerDown: handleOtpSlotPointerDown,
    isOtpSlotReachable: isOtpSlotIndexReachable,
    inputRef,
    otpLength,
    otpSlots,
    activeOtpIndex,
    isOtpComplete,
    isVerifying,
    isResending,
    onResend,
    resendAvailableAt,
    resendCooldownSecondsRemaining,
    hasEmail,
    canResend,
    isResendCooldownActive,
    email,
    type,
    isResetPasswordFlow
  };
}
