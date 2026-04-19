import { computeTextDirection } from '@/utils/common/compute-text-direction';

export type TextDirection = 'ltr' | 'rtl';
export type TextFieldValue =
  | string
  | number
  | readonly string[]
  | null
  | undefined;

interface ResolveTextFieldDirectionOptions {
  fallbackDirection: TextDirection;
  value?: TextFieldValue;
  placeholder?: string;
  type?: string;
  inputMode?: string;
}

const FORCED_LTR_INPUT_TYPES = new Set(['email', 'password']);
const NUMERIC_INPUT_MODES = new Set(['decimal', 'numeric']);

export function normalizeTextFieldValue(value: TextFieldValue) {
  return value == null ? '' : value.toString();
}

export function resolveTextFieldDirection(
  options: ResolveTextFieldDirectionOptions
) {
  const { fallbackDirection, inputMode, placeholder, type, value } = options;

  if (type && FORCED_LTR_INPUT_TYPES.has(type)) {
    return 'ltr';
  }

  if (type === 'number' || (inputMode && NUMERIC_INPUT_MODES.has(inputMode))) {
    return fallbackDirection;
  }

  const normalizedValue = normalizeTextFieldValue(value);

  if (normalizedValue) {
    return computeTextDirection(normalizedValue) ?? fallbackDirection;
  }

  if (placeholder) {
    return computeTextDirection(placeholder) ?? fallbackDirection;
  }

  return fallbackDirection;
}
