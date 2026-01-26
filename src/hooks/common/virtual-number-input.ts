import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';

export interface UseVirtualNumberInputOptions {
  initialValue?: string;
  onChange?: (value: string) => void;
  maxDecimals?: number;
  maxValue?: number;
}

export type UseVirtualNumberInputHook = ReturnType<
  typeof useVirtualNumberInput
>;

export function useVirtualNumberInput(
  options: UseVirtualNumberInputOptions = {}
) {
  const initialValue = options.initialValue ?? '';
  const maxDecimals = options.maxDecimals ?? 2;
  const maxValue = options.maxValue;

  const [internalValue, setInternalValue] = useState(initialValue);
  const onChangeRef = useRef(options.onChange);
  const isControlled = options.initialValue !== undefined;

  useLayoutEffect(() => {
    onChangeRef.current = options.onChange;
  }, [options.onChange]);

  // In controlled mode, use the external value; otherwise use internal state
  const value = isControlled ? (options.initialValue ?? '') : internalValue;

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

  // Store current value in a ref for use in keyboard handlers
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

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
        const currentValue = valueRef.current;
        const newValue = currentValue.slice(0, -1);
        setInternalValue(newValue);
        onChangeRef.current?.(newValue);
        return;
      }

      if (key === 'Delete') {
        e.preventDefault();
        setInternalValue('');
        onChangeRef.current?.('');
        return;
      }

      if (key === '.' || key === ',') {
        e.preventDefault();
        const currentValue = valueRef.current;
        if (currentValue.includes('.')) return;
        const newValue = currentValue === '' ? '0.' : currentValue + '.';
        setInternalValue(newValue);
        onChangeRef.current?.(newValue);
        return;
      }

      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        const currentValue = valueRef.current;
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
          if (!isNaN(numValue) && numValue > maxValue) {
            // Cap at maxValue instead of blocking input
            const hasDecimals = newValue.includes('.');
            newValue = hasDecimals
              ? maxValue.toFixed(maxDecimals)
              : String(maxValue);
          }
        }

        setInternalValue(newValue);
        onChangeRef.current?.(newValue);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [maxDecimals, maxValue]);

  const clear = useCallback(() => {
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

  // Compute display parts for granular rendering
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
