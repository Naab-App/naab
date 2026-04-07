import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { useHotkey } from '@tanstack/react-hotkeys';

export interface UseVirtualNumberInputOptions {
  initialValue?: string;
  onChange?: (value: string) => void;
  maxDecimals?: number;
  maxValue?: number;
  replaceFirstDigitSessionId?: number;
}

export type UseVirtualNumberInputHook = ReturnType<
  typeof useVirtualNumberInput
>;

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

export function useVirtualNumberInput(
  options: UseVirtualNumberInputOptions = {}
) {
  const initialValue = options.initialValue ?? '';
  const maxDecimals = options.maxDecimals ?? 2;
  const maxValue = options.maxValue;
  const replaceFirstDigitSessionId = options.replaceFirstDigitSessionId;

  const [internalValue, setInternalValue] = useState(initialValue);
  const onChangeRef = useRef(options.onChange);
  const replaceFirstDigitPendingRef = useRef(false);
  const isControlled = options.initialValue !== undefined;

  useEffect(() => {
    if (replaceFirstDigitSessionId === undefined) {
      return;
    }
    replaceFirstDigitPendingRef.current = true;
  }, [replaceFirstDigitSessionId]);

  useLayoutEffect(() => {
    onChangeRef.current = options.onChange;
  }, [options.onChange]);

  const value = isControlled ? (options.initialValue ?? '') : internalValue;

  const formatDisplayValue = useCallback(
    (val: string): string => {
      if (!val) return '';

      const num = parseFloat(val);
      if (Number.isNaN(num)) return val;

      const [intPart, decimalPart = ''] = val.split('.');
      const formattedInt = parseInt(intPart || '0', 10).toLocaleString('en-US');
      const paddedDecimals = decimalPart.padEnd(maxDecimals, '0');

      return `${formattedInt}.${paddedDecimals}`;
    },
    [maxDecimals]
  );

  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const canHandleKey = useCallback((event: KeyboardEvent) => {
    return !isEditableTarget(event.target);
  }, []);

  const removeLastCharacter = useCallback(() => {
    replaceFirstDigitPendingRef.current = false;
    const currentValue = valueRef.current;
    const newValue = currentValue.slice(0, -1);
    setInternalValue(newValue);
    onChangeRef.current?.(newValue);
  }, []);

  const clearValue = useCallback(() => {
    replaceFirstDigitPendingRef.current = false;
    setInternalValue('');
    onChangeRef.current?.('');
  }, []);

  const appendDecimalPoint = useCallback(() => {
    let currentValue = valueRef.current;
    if (replaceFirstDigitPendingRef.current) {
      replaceFirstDigitPendingRef.current = false;
      currentValue = '';
    }
    if (currentValue.includes('.')) return;
    const newValue = currentValue === '' ? '0.' : `${currentValue}.`;
    setInternalValue(newValue);
    onChangeRef.current?.(newValue);
  }, []);

  const appendDigit = useCallback(
    (key: string) => {
      let currentValue = valueRef.current;
      if (replaceFirstDigitPendingRef.current) {
        replaceFirstDigitPendingRef.current = false;
        currentValue = '';
      }
      const decimalIndex = currentValue.indexOf('.');
      if (decimalIndex !== -1) {
        const decimals = currentValue.length - decimalIndex - 1;
        if (decimals >= maxDecimals) return;
      }

      let newValue = currentValue + key;

      if (
        newValue.startsWith('0') &&
        newValue.length > 1 &&
        newValue[1] !== '.'
      ) {
        newValue = newValue.replace(/^0+/, '') || '0';
      }

      if (maxValue !== undefined) {
        const numValue = parseFloat(newValue);
        if (!Number.isNaN(numValue) && numValue > maxValue) {
          const hasDecimals = newValue.includes('.');
          newValue = hasDecimals
            ? maxValue.toFixed(maxDecimals)
            : String(maxValue);
        }
      }

      setInternalValue(newValue);
      onChangeRef.current?.(newValue);
    },
    [maxDecimals, maxValue]
  );

  useHotkey(
    'Backspace',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      removeLastCharacter();
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  useHotkey(
    'Delete',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      clearValue();
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  useHotkey(
    '.',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      appendDecimalPoint();
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  useHotkey(
    ',',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      appendDecimalPoint();
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  useHotkey(
    '0',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      appendDigit('0');
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  useHotkey(
    '1',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      appendDigit('1');
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  useHotkey(
    '2',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      appendDigit('2');
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  useHotkey(
    '3',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      appendDigit('3');
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  useHotkey(
    '4',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      appendDigit('4');
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  useHotkey(
    '5',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      appendDigit('5');
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  useHotkey(
    '6',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      appendDigit('6');
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  useHotkey(
    '7',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      appendDigit('7');
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  useHotkey(
    '8',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      appendDigit('8');
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  useHotkey(
    '9',
    (event: KeyboardEvent) => {
      if (!canHandleKey(event)) return;
      appendDigit('9');
    },
    {
      ignoreInputs: false,
      preventDefault: true,
      requireReset: false
    }
  );

  const clear = useCallback(() => {
    replaceFirstDigitPendingRef.current = false;
    setInternalValue('');
    onChangeRef.current?.('');
  }, []);

  const setValueExternal = useCallback((newValue: string) => {
    setInternalValue(newValue);
    onChangeRef.current?.(newValue);
  }, []);

  const displayValue = formatDisplayValue(value);
  const isEmpty = value === '' || value === '0';
  const numericValue = parseFloat(value) || 0;

  const displayParts = useMemo(() => {
    const [intPart, decimalPart] = value.split('.');
    const hasDot = value.includes('.');
    const enteredDecimals = decimalPart ?? '';
    const paddingDecimals = '0'.repeat(
      Math.max(0, maxDecimals - enteredDecimals.length)
    );
    const formattedInt = parseInt(intPart || '0', 10).toLocaleString('en-US');

    return {
      integerPart: formattedInt,
      hasDot,
      enteredDecimals,
      paddingDecimals
    };
  }, [value, maxDecimals]);

  return {
    value,
    setValue: setValueExternal,
    displayValue,
    displayParts,
    isEmpty,
    numericValue,
    clear
  };
}
