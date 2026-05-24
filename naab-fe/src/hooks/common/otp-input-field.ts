import {
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
  type MutableRefObject,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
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
  const firstEmptyIndex = getFirstEmptyOtpIndex(nextOtpSlots);

  if (firstEmptyIndex !== null && currentIndex >= otpLength - 1) {
    return firstEmptyIndex;
  }

  return Math.min(currentIndex + 1, otpLength - 1);
}

function resolveOtpBackspaceChange(
  otpSlots: string[],
  cursorIndex: number,
  otpLength: number
): { otpSlots: string[]; cursorIndex: number } | null {
  const currentIndex = Math.min(Math.max(cursorIndex, 0), otpLength - 1);
  const nextSlots = otpSlots.slice(0, otpLength);

  if (nextSlots[currentIndex]) {
    nextSlots[currentIndex] = '';

    return { otpSlots: nextSlots, cursorIndex: currentIndex };
  }

  const previousIndex = currentIndex - 1;
  if (previousIndex < 0) {
    return null;
  }

  nextSlots[previousIndex] = '';

  return { otpSlots: nextSlots, cursorIndex: previousIndex };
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

      return;
    }

    if (props.disabled || lastCompletedOtpRef.current === code) {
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
      props.field.onChange(nextOtpSlots.slice(0, props.otpLength).join(''));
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

  const focusSlot = useCallback(
    (index: number) => {
      if (props.disabled || index < 0 || index >= props.otpLength) {
        return;
      }

      setActiveOtpIndex(index);
      props.inputRef.current?.focus();
      props.inputRef.current?.setSelectionRange(index, index);
    },
    [props.disabled, props.inputRef, props.otpLength]
  );

  const onSlotPointerDown = useCallback(
    (event: PointerEvent<HTMLButtonElement>, index: number) => {
      event.preventDefault();
      focusSlot(index);
    },
    [focusSlot]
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

  const onInputKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.isComposing || props.disabled) {
        return;
      }

      if (event.key === 'ArrowLeft') {
        const previousIndex = activeOtpIndex - 1;
        if (previousIndex < 0) {
          return;
        }

        event.preventDefault();
        setActiveOtpIndex(previousIndex);

        return;
      }

      if (event.key === 'ArrowRight') {
        const nextIndex = activeOtpIndex + 1;
        if (nextIndex >= props.otpLength) {
          return;
        }

        event.preventDefault();
        setActiveOtpIndex(nextIndex);
      }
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

  return {
    code,
    otpSlots,
    activeOtpIndex,
    setInputRef,
    onInputBeforeInput,
    onInputChange,
    onInputKeyDown,
    onSlotPointerDown
  };
}
