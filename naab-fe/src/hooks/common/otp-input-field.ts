import {
  type ChangeEvent,
  type FormEvent,
  type MutableRefObject,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { type UseHotkeyOptions, useHotkey } from '@tanstack/react-hotkeys';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';

const OTP_DIGIT_PATTERN = /^[0-9]$/;

interface OtpInputFieldValue {
  value?: string;
  name: string;
  onChange: (value: string) => void;
  onBlur: () => void;
}

interface UseOtpInputFieldProps {
  field: OtpInputFieldValue;
  fieldRef: (element: HTMLInputElement | null) => void;
  inputRef: MutableRefObject<HTMLInputElement | null>;
  otpLength: number;
  onComplete: () => void;
  disabled: boolean;
  autoFocus?: boolean;
}

function getOtpSlots(code: string, otpLength: number): string[] {
  return Array.from({ length: otpLength }, (_, index) => code[index] ?? '');
}

function sanitizeOtpCode(value: string, otpLength: number): string {
  return value.replace(/\D/g, '').slice(0, otpLength);
}

function getFirstEmptyOtpIndex(otpSlots: string[]): number | null {
  const emptyIndex = otpSlots.findIndex((slot) => !slot);

  return emptyIndex === -1 ? null : emptyIndex;
}

function getNextActiveOtpIndex(
  currentIndex: number,
  nextOtpSlots: string[],
  otpLength: number
): number {
  const nextIndex = Math.min(currentIndex + 1, otpLength - 1);
  const firstEmptyIndex = getFirstEmptyOtpIndex(nextOtpSlots);

  if (firstEmptyIndex !== null && currentIndex === otpLength - 1) {
    return firstEmptyIndex;
  }

  return nextIndex;
}

function resolveOtpBackspaceChange(
  otpSlots: string[],
  cursorIndex: number,
  otpLength: number
): { otpSlots: string[]; cursorIndex: number } | null {
  const clamped = Math.min(Math.max(cursorIndex, 0), otpLength);
  const currentIndex = Math.min(clamped, otpLength - 1);
  const nextSlots = otpSlots.slice(0, otpLength);

  if (nextSlots[currentIndex]) {
    nextSlots[currentIndex] = '';

    return { otpSlots: nextSlots, cursorIndex: currentIndex };
  }

  const previousIndex = clamped - 1;
  if (previousIndex < 0) {
    return null;
  }

  nextSlots[previousIndex] = '';

  return { otpSlots: nextSlots, cursorIndex: previousIndex };
}

function useOtpInputFieldHotkeys(
  enabled: boolean,
  handlers: {
    onDigit: (event: KeyboardEvent) => void;
    onDeleteBackward: (event: KeyboardEvent) => void;
    onMoveBackward: (event: KeyboardEvent) => void;
    onMoveForward: (event: KeyboardEvent) => void;
  }
) {
  const options = useMemo<UseHotkeyOptions>(
    () => ({
      enabled,
      ignoreInputs: false,
      preventDefault: false,
      stopPropagation: false,
      conflictBehavior: 'allow'
    }),
    [enabled]
  );

  useHotkey('0', handlers.onDigit, options);
  useHotkey('1', handlers.onDigit, options);
  useHotkey('2', handlers.onDigit, options);
  useHotkey('3', handlers.onDigit, options);
  useHotkey('4', handlers.onDigit, options);
  useHotkey('5', handlers.onDigit, options);
  useHotkey('6', handlers.onDigit, options);
  useHotkey('7', handlers.onDigit, options);
  useHotkey('8', handlers.onDigit, options);
  useHotkey('9', handlers.onDigit, options);
  useHotkey('Backspace', handlers.onDeleteBackward, options);
  useHotkey('ArrowLeft', handlers.onMoveBackward, options);
  useHotkey('ArrowRight', handlers.onMoveForward, options);
}

export function useOtpInputField(props: UseOtpInputFieldProps) {
  const code = sanitizeOtpCode(props.field.value ?? '', props.otpLength);
  const otpSlots = useMemo(
    () => getOtpSlots(code, props.otpLength),
    [code, props.otpLength]
  );
  const [activeOtpIndex, setActiveOtpIndex] = useState(() => {
    const slots = getOtpSlots(code, props.otpLength);
    const firstEmpty = getFirstEmptyOtpIndex(slots);

    return firstEmpty ?? Math.max(props.otpLength - 1, 0);
  });
  const lastCompletedOtpRef = useRef<string | null>(null);
  const isOtpComplete = otpSlots.every((slot) => !!slot);

  useEffect(() => {
    setActiveOtpIndex((index) =>
      Math.min(index, Math.max(props.otpLength - 1, 0))
    );
  }, [props.otpLength]);

  useEffect(() => {
    if (!isOtpComplete) {
      lastCompletedOtpRef.current = null;
    }
  }, [isOtpComplete]);

  useEffect(() => {
    if (
      !isOtpComplete ||
      props.disabled ||
      lastCompletedOtpRef.current === code
    ) {
      return;
    }

    lastCompletedOtpRef.current = code;
    props.onComplete();
  }, [code, isOtpComplete, props.disabled, props.onComplete]);

  useEffect(() => {
    if (!resolveAutoFocus(!!props.autoFocus) || props.disabled) {
      return;
    }

    const focusInput = () => focusAutoFocusTarget(props.inputRef.current);
    const timeoutId = window.setTimeout(() => {
      window.requestAnimationFrame(() => {
        focusInput();
        window.setTimeout(focusInput, 100);
      });
    }, 50);

    return () => window.clearTimeout(timeoutId);
  }, [props.autoFocus, props.disabled, props.inputRef]);

  const setCode = useCallback(
    (nextOtpSlots: string[]) => {
      props.field.onChange(
        Array.from(
          { length: props.otpLength },
          (_, index) => nextOtpSlots[index] ?? ''
        ).join('')
      );
    },
    [props.field.onChange, props.otpLength]
  );

  const commitDigit = useCallback(
    (digit: string) => {
      const nextOtpSlots = otpSlots.slice(0, props.otpLength);
      nextOtpSlots[activeOtpIndex] = digit;
      setCode(nextOtpSlots);
      setActiveOtpIndex(
        getNextActiveOtpIndex(activeOtpIndex, nextOtpSlots, props.otpLength)
      );
    },
    [activeOtpIndex, otpSlots, props.otpLength, setCode]
  );

  const commitBackspace = useCallback(() => {
    const change = resolveOtpBackspaceChange(
      otpSlots,
      activeOtpIndex,
      props.otpLength
    );

    if (!change) {
      return false;
    }

    setCode(change.otpSlots);
    setActiveOtpIndex(change.cursorIndex);

    return true;
  }, [activeOtpIndex, otpSlots, props.otpLength, setCode]);

  const onInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      if (props.disabled) {
        return;
      }

      const nextCode = sanitizeOtpCode(
        event.currentTarget.value,
        props.otpLength
      );
      const nextSlots = getOtpSlots(nextCode, props.otpLength);
      const firstEmptyIndex = getFirstEmptyOtpIndex(nextSlots);

      setCode(nextSlots);
      setActiveOtpIndex(firstEmptyIndex ?? props.otpLength - 1);
    },
    [props.disabled, props.otpLength, setCode]
  );

  const isSlotReachable = useCallback(
    (index: number) => index >= 0 && index < props.otpLength,
    [props.otpLength]
  );

  const onSlotClick = useCallback(
    (index: number) => {
      if (props.disabled || !isSlotReachable(index)) {
        return;
      }

      setActiveOtpIndex(index);
      props.inputRef.current?.focus();
      props.inputRef.current?.setSelectionRange(index, index);
    },
    [isSlotReachable, props.disabled, props.inputRef]
  );

  const onSlotPointerDown = useCallback(
    (event: PointerEvent<HTMLButtonElement>, index: number) => {
      event.preventDefault();
      onSlotClick(index);
    },
    [onSlotClick]
  );

  const onInputBeforeInput = useCallback(
    (event: FormEvent<HTMLInputElement>) => {
      if (
        props.disabled ||
        typeof InputEvent === 'undefined' ||
        !(event.nativeEvent instanceof InputEvent)
      ) {
        return;
      }

      if (event.nativeEvent.inputType === 'deleteContentBackward') {
        if (!commitBackspace()) {
          return;
        }

        event.preventDefault();

        return;
      }

      const digit = event.nativeEvent.data ?? '';
      if (!OTP_DIGIT_PATTERN.test(digit)) {
        return;
      }

      event.preventDefault();
      commitDigit(digit);
    },
    [commitBackspace, commitDigit, props.disabled]
  );

  const onDigit = useCallback(
    (event: KeyboardEvent) => {
      if (
        event.isComposing ||
        props.disabled ||
        !OTP_DIGIT_PATTERN.test(event.key)
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      commitDigit(event.key);
    },
    [commitDigit, props.disabled]
  );

  const onDeleteBackward = useCallback(
    (event: KeyboardEvent) => {
      if (event.isComposing || props.disabled || !commitBackspace()) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
    },
    [commitBackspace, props.disabled]
  );

  const onMoveBackward = useCallback(
    (event: KeyboardEvent) => {
      if (event.isComposing || props.disabled) {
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
    [activeOtpIndex, props.disabled]
  );

  const onMoveForward = useCallback(
    (event: KeyboardEvent) => {
      if (event.isComposing || props.disabled) {
        return;
      }

      const nextIndex = activeOtpIndex + 1;
      if (nextIndex >= props.otpLength) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      setActiveOtpIndex(nextIndex);
    },
    [activeOtpIndex, props.disabled, props.otpLength]
  );

  const setInputRef = useCallback(
    (element: HTMLInputElement | null) => {
      props.inputRef.current = element;
      props.fieldRef(element);
    },
    [props.fieldRef, props.inputRef]
  );

  useOtpInputFieldHotkeys(!props.disabled, {
    onDigit,
    onDeleteBackward,
    onMoveBackward,
    onMoveForward
  });

  return {
    code,
    otpSlots,
    activeOtpIndex,
    setInputRef,
    onInputBeforeInput,
    onInputChange,
    onSlotPointerDown,
    onSlotClick,
    isSlotReachable
  };
}
