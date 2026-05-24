import type {
  ResolveTextFieldDirectionOptions,
  TextDirection,
  TextFieldValue
} from '@/@types/common/utils/resolve-text-field-direction';
import { computeTextDirection } from '@/utils/common/text-direction';

export function normalizeTextFieldValue(value: TextFieldValue): string {
  return value == null ? '' : value.toString();
}

export function resolveTextFieldDirection(
  options: ResolveTextFieldDirectionOptions
): TextDirection {
  if (options.ignoreEffectiveDir) {
    return options.fallbackDirection;
  }

  const type = options.type;
  if (type === 'email' || type === 'password') {
    return 'ltr';
  }

  if (
    type === 'number' ||
    options.inputMode === 'decimal' ||
    options.inputMode === 'numeric'
  ) {
    return options.fallbackDirection;
  }

  const text =
    normalizeTextFieldValue(options.value) || options.placeholder || '';

  return computeTextDirection(text) ?? options.fallbackDirection;
}
