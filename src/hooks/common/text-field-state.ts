import { useDirection } from '@/hooks/common/direction';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import {
  normalizeTextFieldValue,
  resolveTextFieldDirection,
  type TextDirection,
  type TextFieldValue
} from '@/utils/common/resolve-text-field-direction';

interface UseTextFieldStateOptions {
  value: TextFieldValue;
  preferredDir?: TextDirection;
  ignoreEffectiveDir?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
  type?: string;
  inputMode?: string;
}

export function useTextFieldState(options: UseTextFieldStateOptions) {
  const {
    value,
    preferredDir,
    ignoreEffectiveDir,
    autoFocus,
    placeholder,
    type,
    inputMode
  } = options;
  const documentDirection = useDirection();
  const fallbackDirection = preferredDir ?? documentDirection;
  const currentValue = normalizeTextFieldValue(value);

  return {
    currentValue,
    hasValue: currentValue.length > 0,
    resolvedAutoFocus: autoFocus && canAutoFocus(),
    resolvedDir: ignoreEffectiveDir
      ? fallbackDirection
      : resolveTextFieldDirection({
          fallbackDirection,
          inputMode,
          placeholder,
          type,
          value: currentValue
        })
  };
}
