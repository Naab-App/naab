import { useDirection } from '@/hooks/common/direction';
import { resolveAutoFocus } from '@/utils/common/can-auto-focus';
import {
  type TextDirection,
  type TextFieldValue,
  normalizeTextFieldValue,
  resolveTextFieldDirection
} from '@/utils/common/resolve-text-field-direction';

interface TextFieldStatePropsHook {
  value: TextFieldValue;
  preferredDir?: TextDirection;
  ignoreEffectiveDir?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
  type?: string;
  inputMode?: string;
}

export function useTextFieldState(props: TextFieldStatePropsHook) {
  const {
    value,
    preferredDir,
    ignoreEffectiveDir,
    autoFocus,
    placeholder,
    type,
    inputMode
  } = props;
  const documentDirection = useDirection();
  const fallbackDirection = preferredDir ?? documentDirection;
  const currentValue = normalizeTextFieldValue(value);

  return {
    currentValue,
    hasValue: currentValue.length > 0,
    resolvedAutoFocus: resolveAutoFocus(!!autoFocus),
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
