import type {
  ResolveTextFieldDirectionOptions,
  TextFieldValue
} from '@/@types/common/utils/resolve-text-field-direction';
import { computeTextDirection } from '@/utils/common/compute-text-direction';

export type {
  TextDirection,
  TextFieldValue
} from '@/@types/common/utils/resolve-text-field-direction';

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
