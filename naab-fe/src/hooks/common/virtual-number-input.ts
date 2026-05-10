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

export interface VirtualNumberInputPropsHook {
  initialValue?: string;
  onChange?: (value: string) => void;
  maxDecimals?: number;
  maxValue?: number;
  replaceFirstDigitSessionId?: number;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.isContentEditable
  );
}

function normalizeLeadingZeros(value: string): string {
  if (!value.startsWith('0') || value.length <= 1 || value[1] === '.') {
    return value;
  }

  return value.replace(/^0+/, '') || '0';
}

function clampToMaxValue(
  value: string,
  maxValue: number | undefined,
  maxDecimals: number
): string {
  if (maxValue === undefined) {
    return value;
  }

  const numericValue = Number.parseFloat(value);
  if (Number.isNaN(numericValue) || numericValue <= maxValue) {
    return value;
  }

  return value.includes('.') ? maxValue.toFixed(maxDecimals) : String(maxValue);
}

function formatDisplayParts(value: string, maxDecimals: number) {
  const [integerPart, decimalPart] = value.split('.');
  const hasDot = value.includes('.');
  const enteredDecimals = decimalPart ?? '';
  const paddingDecimals = '0'.repeat(
    Math.max(0, maxDecimals - enteredDecimals.length)
  );

  return {
    integerPart: Number.parseInt(integerPart || '0', 10).toLocaleString(
      'en-US'
    ),
    hasDot,
    enteredDecimals,
    paddingDecimals
  };
}

export function useVirtualNumberInput(props: VirtualNumberInputPropsHook = {}) {
  const initialValue = props.initialValue ?? '';
  const maxDecimals = props.maxDecimals ?? 2;
  const isControlled = props.initialValue !== undefined;
  const [internalValue, setInternalValue] = useState(initialValue);
  const onChangeRef = useRef(props.onChange);
  const replaceFirstDigitPendingRef = useRef(false);
  const value = isControlled ? initialValue : internalValue;
  const valueRef = useRef(value);

  useEffect(() => {
    if (props.replaceFirstDigitSessionId === undefined) {
      return;
    }

    replaceFirstDigitPendingRef.current = true;
  }, [props.replaceFirstDigitSessionId]);

  useLayoutEffect(() => {
    onChangeRef.current = props.onChange;
  }, [props.onChange]);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const commitValue = useCallback(
    (nextValue: string) => {
      if (!isControlled) {
        setInternalValue(nextValue);
      }

      onChangeRef.current?.(nextValue);
    },
    [isControlled]
  );

  const getWritableValue = useCallback(() => {
    if (replaceFirstDigitPendingRef.current) {
      replaceFirstDigitPendingRef.current = false;

      return '';
    }

    return valueRef.current;
  }, []);

  const removeLastCharacter = useCallback(() => {
    replaceFirstDigitPendingRef.current = false;
    commitValue(valueRef.current.slice(0, -1));
  }, [commitValue]);

  const clear = useCallback(() => {
    replaceFirstDigitPendingRef.current = false;
    commitValue('');
  }, [commitValue]);

  const appendDecimalPoint = useCallback(() => {
    const currentValue = getWritableValue();
    if (currentValue.includes('.')) {
      return;
    }

    commitValue(currentValue === '' ? '0.' : `${currentValue}.`);
  }, [commitValue, getWritableValue]);

  const appendDigit = useCallback(
    (digit: string) => {
      const currentValue = getWritableValue();
      const decimalIndex = currentValue.indexOf('.');

      if (decimalIndex !== -1) {
        const decimalsCount = currentValue.length - decimalIndex - 1;
        if (decimalsCount >= maxDecimals) {
          return;
        }
      }

      const nextValue = clampToMaxValue(
        normalizeLeadingZeros(`${currentValue}${digit}`),
        props.maxValue,
        maxDecimals
      );

      commitValue(nextValue);
    },
    [commitValue, getWritableValue, maxDecimals, props.maxValue]
  );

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

      if (event.key === 'Backspace') {
        event.preventDefault();
        removeLastCharacter();

        return;
      }

      if (event.key === 'Delete') {
        event.preventDefault();
        clear();

        return;
      }

      if (DECIMAL_KEYS.has(event.key)) {
        event.preventDefault();
        appendDecimalPoint();

        return;
      }

      if (!DIGIT_PATTERN.test(event.key)) {
        return;
      }

      event.preventDefault();
      appendDigit(event.key);
    },
    [appendDecimalPoint, appendDigit, clear, removeLastCharacter]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  const displayParts = useMemo(
    () => formatDisplayParts(value, maxDecimals),
    [maxDecimals, value]
  );
  const displayValue = `${displayParts.integerPart}.${displayParts.enteredDecimals}${displayParts.paddingDecimals}`;
  const isEmpty = value === '' || value === '0';
  const numericValue = Number.parseFloat(value) || 0;

  return {
    value,
    setValue: commitValue,
    displayValue,
    displayParts,
    isEmpty,
    numericValue,
    clear
  };
}
