import {
  useCallback,
  useEffect,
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

function shouldArmReplaceFirstDigit(
  previousSessionId: number | undefined,
  nextSessionId: number
) {
  if (previousSessionId === undefined) {
    return nextSessionId > 0;
  }

  return previousSessionId !== nextSessionId;
}

function getNextValueAfterKey(
  key: string,
  current: string,
  options: { maxDecimals: number; maxValue?: number; replaceFirstDigit: boolean }
): string | null {
  let working = current;
  if (options.replaceFirstDigit) {
    working = '';
  }

  if (DECIMAL_KEYS.has(key)) {
    if (working.includes('.')) return null;

    return working === '' ? '0.' : `${working}.`;
  }

  if (!DIGIT_PATTERN.test(key)) return null;

  const decimalIndex = working.indexOf('.');
  if (
    decimalIndex !== -1 &&
    working.length - decimalIndex - 1 >= options.maxDecimals
  ) {
    return null;
  }

  return clampToMaxValue(
    normalizeLeadingZeros(`${working}${key}`),
    options.maxValue,
    options.maxDecimals
  );
}

export function useVirtualNumberInput(props: VirtualNumberInputPropsHook = {}) {
  const initialValue = props.initialValue ?? '';
  const maxDecimals = props.maxDecimals ?? 2;
  const maxValue = props.maxValue;
  const isControlled = props.initialValue !== undefined;
  const [internalValue, setInternalValue] = useState(initialValue);
  const onChangeRef = useRef(props.onChange);
  const replaceFirstDigitPendingRef = useRef(false);
  const replaceFirstDigitSessionIdRef = useRef<number | undefined>(undefined);
  const value = isControlled ? initialValue : internalValue;
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    const sessionId = props.replaceFirstDigitSessionId;
    if (sessionId === undefined) return;

    const previousSessionId = replaceFirstDigitSessionIdRef.current;
    replaceFirstDigitSessionIdRef.current = sessionId;

    if (shouldArmReplaceFirstDigit(previousSessionId, sessionId)) {
      replaceFirstDigitPendingRef.current = true;
    }
  }, [props.replaceFirstDigitSessionId]);

  useEffect(() => {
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

      const replaceFirstDigit = replaceFirstDigitPendingRef.current;
      if (replaceFirstDigit) {
        replaceFirstDigitPendingRef.current = false;
      }

      const nextValue = getNextValueAfterKey(key, valueRef.current, {
        maxDecimals,
        maxValue,
        replaceFirstDigit
      });

      if (nextValue === null) return;

      commitValue(nextValue);
    },
    [clear, commitValue, maxDecimals, maxValue]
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
    displayParts,
    isEmpty: value === '' || value === '0',
    numericValue: Number.parseFloat(value) || 0,
    clear
  };
}
