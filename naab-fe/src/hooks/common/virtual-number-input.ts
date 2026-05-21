import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';

const DECIMAL_KEYS = new Set(['.', ',']);
const DIGIT_PATTERN = /^\d$/;

interface VirtualNumberInputPropsHook {
  initialValue?: string;
  onChange?: (value: string) => void;
  maxDecimals?: number;
  maxValue?: number;
  replaceFirstDigitSessionId?: number;
}

const isEditableTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.isContentEditable);

const normalizeLeadingZeros = (value: string) =>
  !value.startsWith('0') || value.length <= 1 || value[1] === '.'
    ? value
    : value.replace(/^0+/, '') || '0';

function clampToMaxValue(
  value: string,
  maxValue: number | undefined,
  maxDecimals: number
) {
  if (maxValue === undefined) return value;

  const numericValue = Number.parseFloat(value);
  if (Number.isNaN(numericValue) || numericValue <= maxValue) return value;

  return value.includes('.') ? maxValue.toFixed(maxDecimals) : String(maxValue);
}

function formatDisplayParts(value: string, maxDecimals: number) {
  const [integerPart, decimalPart] = value.split('.');
  const enteredDecimals = decimalPart ?? '';

  return {
    integerPart: Number.parseInt(integerPart || '0', 10).toLocaleString(
      'en-US'
    ),
    hasDot: value.includes('.'),
    enteredDecimals,
    paddingDecimals: '0'.repeat(
      Math.max(0, maxDecimals - enteredDecimals.length)
    )
  };
}

export function useVirtualNumberInput(props: VirtualNumberInputPropsHook = {}) {
  const initialValue = props.initialValue ?? '';
  const maxDecimals = props.maxDecimals ?? 2;
  const isControlled = props.initialValue !== undefined;
  const [internalValue, setInternalValue] = useState(initialValue);
  const onChangeRef = useRef(props.onChange);
  const replaceFirstDigitPendingRef = useRef(false);
  const replaceFirstDigitSessionIdRef = useRef<number | undefined>(undefined);
  const value = isControlled ? initialValue : internalValue;
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    if (props.replaceFirstDigitSessionId === undefined) {
      return;
    }

    const previousSessionId = replaceFirstDigitSessionIdRef.current;
    replaceFirstDigitSessionIdRef.current = props.replaceFirstDigitSessionId;

    if (previousSessionId === undefined) {
      if (props.replaceFirstDigitSessionId > 0) {
        replaceFirstDigitPendingRef.current = true;
      }

      return;
    }

    if (previousSessionId !== props.replaceFirstDigitSessionId) {
      replaceFirstDigitPendingRef.current = true;
    }
  }, [props.replaceFirstDigitSessionId]);

  useLayoutEffect(() => {
    onChangeRef.current = props.onChange;
  }, [props.onChange]);

  const commitValue = useCallback(
    (nextValue: string) => {
      if (!isControlled) setInternalValue(nextValue);
      onChangeRef.current?.(nextValue);
    },
    [isControlled]
  );

  const clear = useCallback(() => {
    replaceFirstDigitPendingRef.current = false;
    commitValue('');
  }, [commitValue]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (
        isEditableTarget(event.target) ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }

      const { key } = event;
      const isHandledKey =
        key === 'Backspace' ||
        key === 'Delete' ||
        DECIMAL_KEYS.has(key) ||
        DIGIT_PATTERN.test(key);

      if (!isHandledKey) return;

      event.preventDefault();

      if (key === 'Backspace') {
        replaceFirstDigitPendingRef.current = false;
        commitValue(valueRef.current.slice(0, -1));

        return;
      }

      if (key === 'Delete') {
        clear();

        return;
      }

      let current = valueRef.current;
      if (replaceFirstDigitPendingRef.current) {
        replaceFirstDigitPendingRef.current = false;
        current = '';
      }

      if (DECIMAL_KEYS.has(key)) {
        if (!current.includes('.')) {
          commitValue(current === '' ? '0.' : `${current}.`);
        }

        return;
      }

      const decimalIndex = current.indexOf('.');
      if (
        decimalIndex !== -1 &&
        current.length - decimalIndex - 1 >= maxDecimals
      ) {
        return;
      }

      commitValue(
        clampToMaxValue(
          normalizeLeadingZeros(`${current}${key}`),
          props.maxValue,
          maxDecimals
        )
      );
    },
    [clear, commitValue, maxDecimals, props.maxValue]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);

    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const displayParts = useMemo(
    () => formatDisplayParts(value, maxDecimals),
    [maxDecimals, value]
  );

  return {
    value,
    setValue: commitValue,
    displayValue: `${displayParts.integerPart}.${displayParts.enteredDecimals}${displayParts.paddingDecimals}`,
    displayParts,
    isEmpty: value === '' || value === '0',
    numericValue: Number.parseFloat(value) || 0,
    clear
  };
}
