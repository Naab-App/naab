import { useCallback, useEffect, useRef, useState } from 'react';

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
  const maxDecimals = props.maxDecimals ?? 2;
  const isControlled = props.initialValue !== undefined;
  const [internalValue, setInternalValue] = useState(props.initialValue ?? '');
  const onChangeRef = useRef(props.onChange);
  const replaceFirstDigitPendingRef = useRef(false);
  const value = isControlled ? (props.initialValue ?? '') : internalValue;
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    if (props.replaceFirstDigitSessionId !== undefined) {
      replaceFirstDigitPendingRef.current = true;
    }
  }, [props.replaceFirstDigitSessionId]);

  onChangeRef.current = props.onChange;

  const commitValue = useCallback(
    (nextValue: string) => {
      if (!isControlled) setInternalValue(nextValue);
      onChangeRef.current?.(nextValue);
    },
    [isControlled]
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
        replaceFirstDigitPendingRef.current = false;
        commitValue('');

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
    [commitValue, maxDecimals, props.maxValue]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);

    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return {
    displayParts: formatDisplayParts(value, maxDecimals),
    isEmpty: value === '' || value === '0'
  };
}
