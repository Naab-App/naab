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

interface OtpBackspaceChangeOptions {
  otpSlots: string[];
  cursorIndex: number;
  otpLength: number;
}

interface OtpBackspaceChange {
  otpSlots: string[];
  cursorIndex: number;
}

interface OtpSlotReachabilityOptions {
  index: number;
  otpLength: number;
}

interface ReplaceOtpDigitOptions {
  otpSlots: string[];
  digit: string;
  index: number;
  otpLength: number;
}

interface OtpInputFieldHotkeysProps {
  enabled: boolean;
  onDigit: (event: KeyboardEvent) => void;
  onDeleteBackward: (event: KeyboardEvent) => void;
  onMoveBackward: (event: KeyboardEvent) => void;
  onMoveForward: (event: KeyboardEvent) => void;
}

function clampCursorIndex(cursorIndex: number, otpLength: number): number {
  return Math.min(Math.max(cursorIndex, 0), otpLength);
}

function replaceOtpDigit(options: ReplaceOtpDigitOptions): string[] {
  const nextSlots = options.otpSlots.slice(0, options.otpLength);
  nextSlots[options.index] = options.digit;

  return nextSlots;
}

function isDigitKey(key: string): boolean {
  return /^[0-9]$/.test(key);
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

function getInitialActiveOtpIndex(value: string, otpLength: number): number {
  const otpSlots = getOtpSlots(value, otpLength);
  const firstEmptyIndex = getFirstEmptyOtpIndex(otpSlots);

  return firstEmptyIndex ?? Math.max(otpLength - 1, 0);
}

function areOtpSlotsComplete(otpSlots: string[]): boolean {
  return otpSlots.every((slot) => !!slot);
}

function useOtpInputFieldHotkeys(props: OtpInputFieldHotkeysProps) {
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

export function getOtpSlots(code: string, otpLength: number): string[] {
  return Array.from({ length: otpLength }, (_, index) => code[index] ?? '');
}

export function sanitizeOtpCode(value: string, otpLength: number): string {
  return value.replace(/\D/g, '').slice(0, otpLength);
}

export function isOtpSlotReachable(
  options: OtpSlotReachabilityOptions
): boolean {
  return options.index >= 0 && options.index < options.otpLength;
}

export function resolveOtpBackspaceChange(
  options: OtpBackspaceChangeOptions
): OtpBackspaceChange | null {
  const cursorIndex = clampCursorIndex(options.cursorIndex, options.otpLength);
  const currentIndex = Math.min(cursorIndex, options.otpLength - 1);
  const nextSlots = options.otpSlots.slice(0, options.otpLength);

  if (nextSlots[currentIndex]) {
    nextSlots[currentIndex] = '';

    return {
      otpSlots: nextSlots,
      cursorIndex: currentIndex
    };
  }

  const previousIndex = cursorIndex - 1;
  if (previousIndex < 0) {
    return null;
  }

  nextSlots[previousIndex] = '';

  return {
    otpSlots: nextSlots,
    cursorIndex: previousIndex
  };
}

export function useOtpInputField(props: UseOtpInputFieldProps) {
  const code = sanitizeOtpCode(props.field.value ?? '', props.otpLength);
  const otpSlots = useMemo(
    () => getOtpSlots(code, props.otpLength),
    [code, props.otpLength]
  );
  const [activeOtpIndex, setActiveOtpIndex] = useState(() =>
    getInitialActiveOtpIndex(code, props.otpLength)
  );
  const lastCompletedOtpRef = useRef<string | null>(null);
  const isOtpComplete = areOtpSlotsComplete(otpSlots);

  useEffect(() => {
    setActiveOtpIndex((currentIndex) => {
      return Math.min(currentIndex, Math.max(props.otpLength - 1, 0));
    });
  }, [props.otpLength]);
  useEffect(() => {
    if (isOtpComplete) {
      return;
    }

    lastCompletedOtpRef.current = null;
  }, [isOtpComplete]);
  useEffect(() => {
    if (!isOtpComplete || props.disabled) {
      return;
    }
    if (lastCompletedOtpRef.current === code) {
      return;
    }

    lastCompletedOtpRef.current = code;
    props.onComplete();
  }, [code, isOtpComplete, props.disabled, props.onComplete]);
  useEffect(() => {
    if (!resolveAutoFocus(!!props.autoFocus) || props.disabled) {
      return;
    }

    const focusInput = () => {
      focusAutoFocusTarget(props.inputRef.current);
    };
    const timeoutId = window.setTimeout(() => {
      window.requestAnimationFrame(() => {
        focusInput();
        window.setTimeout(focusInput, 100);
      });
    }, 50);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [props.autoFocus, props.disabled, props.inputRef]);

  const setCode = useCallback(
    (nextOtpSlots: string[]) => {
      const nextSlots = Array.from(
        { length: props.otpLength },
        (_, index) => nextOtpSlots[index] ?? ''
      );

      props.field.onChange(getOtpCode(nextSlots));
    },
    [props.field.onChange, props.otpLength]
  );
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
    (index: number) =>
      isOtpSlotReachable({
        index,
        otpLength: props.otpLength
      }),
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
        const nextOtpChange = resolveOtpBackspaceChange({
          otpSlots,
          cursorIndex: activeOtpIndex,
          otpLength: props.otpLength
        });

        if (!nextOtpChange) {
          return;
        }

        event.preventDefault();
        setCode(nextOtpChange.otpSlots);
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
        otpLength: props.otpLength
      });

      setCode(nextOtpSlots);
      setActiveOtpIndex(
        getNextActiveOtpIndex({
          currentIndex: activeOtpIndex,
          nextOtpSlots,
          otpLength: props.otpLength
        })
      );
    },
    [activeOtpIndex, otpSlots, props.disabled, props.otpLength, setCode]
  );
  const onDigit = useCallback(
    (event: KeyboardEvent) => {
      if (event.isComposing || props.disabled || !isDigitKey(event.key)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const nextOtpSlots = replaceOtpDigit({
        otpSlots,
        digit: event.key,
        index: activeOtpIndex,
        otpLength: props.otpLength
      });

      setCode(nextOtpSlots);
      setActiveOtpIndex(
        getNextActiveOtpIndex({
          currentIndex: activeOtpIndex,
          nextOtpSlots,
          otpLength: props.otpLength
        })
      );
    },
    [activeOtpIndex, otpSlots, props.disabled, props.otpLength, setCode]
  );
  const onDeleteBackward = useCallback(
    (event: KeyboardEvent) => {
      if (event.isComposing || props.disabled) {
        return;
      }

      const nextOtpChange = resolveOtpBackspaceChange({
        otpSlots,
        cursorIndex: activeOtpIndex,
        otpLength: props.otpLength
      });

      if (!nextOtpChange) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      setCode(nextOtpChange.otpSlots);
      setActiveOtpIndex(nextOtpChange.cursorIndex);
    },
    [activeOtpIndex, otpSlots, props.disabled, props.otpLength, setCode]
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

  useOtpInputFieldHotkeys({
    enabled: !props.disabled,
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
