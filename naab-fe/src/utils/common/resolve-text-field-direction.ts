import type {
  ResolveTextFieldDirectionOptions,
  ResolveTextFieldStateOptions,
  TextDirection,
  TextFieldValue
} from '@/@types/common/utils/resolve-text-field-direction';
import { resolveAutoFocus } from '@/utils/common/can-auto-focus';
import { computeTextDirection } from '@/utils/common/text-direction';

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

  return (
    computeTextDirection(normalizedValue || placeholder || '') ??
    fallbackDirection
  );
}

export function resolveTextFieldState(
  fallbackDirection: TextDirection,
  options: ResolveTextFieldStateOptions
) {
  const currentValue = normalizeTextFieldValue(options.value);

  return {
    currentValue,
    hasValue: currentValue.length > 0,
    resolvedAutoFocus: resolveAutoFocus(Boolean(options.autoFocus)),
    resolvedDir: options.ignoreEffectiveDir
      ? fallbackDirection
      : resolveTextFieldDirection({
          fallbackDirection,
          inputMode: options.inputMode,
          placeholder: options.placeholder,
          type: options.type,
          value: currentValue
        })
  };
}
