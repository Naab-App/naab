import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface UseVirtualNumberInputOptions {
  initialValue?: string;
  onChange?: (value: string) => void;
  maxDecimals?: number;
  maxValue?: number;
}

export type UseVirtualNumberInputHook = ReturnType<typeof useVirtualNumberInput>;

export function useVirtualNumberInput(options: UseVirtualNumberInputOptions = {}) {
  const initialValue = options.initialValue ?? '';
  const maxDecimals = options.maxDecimals ?? 2;
  const maxValue = options.maxValue;

  const [value, setValue] = useState(initialValue);
  const onChangeRef = useRef(options.onChange);
  const isControlled = options.initialValue !== undefined;
  const previousInitialValue = useRef(initialValue);

  useEffect(() => {
    onChangeRef.current = options.onChange;
  }, [options.onChange]);

  // Sync with external value changes (controlled mode)
  useEffect(() => {
    if (isControlled && options.initialValue !== previousInitialValue.current) {
      setValue(options.initialValue ?? '');
      previousInitialValue.current = options.initialValue ?? '';
    }
  }, [isControlled, options.initialValue]);

  const formatDisplayValue = useCallback(
    (val: string): string => {
      if (!val) return '';

      const num = parseFloat(val);
      if (isNaN(num)) return val;

      // Always show decimals, padded to maxDecimals
      const [intPart, decimalPart = ''] = val.split('.');
      const formattedInt = parseInt(intPart || '0', 10).toLocaleString('en-US');
      const paddedDecimals = decimalPart.padEnd(maxDecimals, '0');

      return `${formattedInt}.${paddedDecimals}`;
    },
    [maxDecimals]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      const target = e.target as HTMLElement;
      const isInputElement =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable;

      if (isInputElement) return;

      if (key === 'Backspace') {
        e.preventDefault();
        setValue((prev) => {
          const newValue = prev.slice(0, -1);
          onChangeRef.current?.(newValue);
          return newValue;
        });
        return;
      }

      if (key === 'Delete') {
        e.preventDefault();
        setValue('');
        onChangeRef.current?.('');
        return;
      }

      if (key === '.' || key === ',') {
        e.preventDefault();
        setValue((prev) => {
          if (prev.includes('.')) return prev;
          const newValue = prev === '' ? '0.' : prev + '.';
          onChangeRef.current?.(newValue);
          return newValue;
        });
        return;
      }

      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        setValue((prev) => {
          const decimalIndex = prev.indexOf('.');
          if (decimalIndex !== -1) {
            const decimals = prev.length - decimalIndex - 1;
            if (decimals >= maxDecimals) return prev;
          }

          let newValue = prev + key;

          if (newValue.startsWith('0') && newValue.length > 1 && newValue[1] !== '.') {
            newValue = newValue.replace(/^0+/, '') || '0';
          }

          if (maxValue !== undefined) {
            const numValue = parseFloat(newValue);
            if (!isNaN(numValue) && numValue > maxValue) {
              // Cap at maxValue instead of blocking input
              const hasDecimals = newValue.includes('.');
              newValue = hasDecimals
                ? maxValue.toFixed(maxDecimals)
                : String(maxValue);
            }
          }

          onChangeRef.current?.(newValue);
          return newValue;
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [maxDecimals, maxValue]);

  const clear = useCallback(() => {
    setValue('');
    onChangeRef.current?.('');
  }, []);

  const setValueExternal = useCallback(
    (newValue: string) => {
      setValue(newValue);
      onChangeRef.current?.(newValue);
    },
    []
  );

  const displayValue = formatDisplayValue(value);
  const isEmpty = value === '' || value === '0';
  const numericValue = parseFloat(value) || 0;

  // Compute display parts for granular rendering
  const displayParts = useMemo(() => {
    const [intPart, decimalPart] = value.split('.');
    const hasDot = value.includes('.');
    const enteredDecimals = decimalPart ?? '';
    const paddingDecimals = '0'.repeat(Math.max(0, maxDecimals - enteredDecimals.length));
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
