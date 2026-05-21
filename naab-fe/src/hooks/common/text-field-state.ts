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
  const documentDirection = useDirection();
  const fallbackDirection = props.preferredDir ?? documentDirection;
  const currentValue = normalizeTextFieldValue(props.value);

  return {
    currentValue,
    hasValue: currentValue.length > 0,
    resolvedAutoFocus: resolveAutoFocus(!!props.autoFocus),
    resolvedDir: props.ignoreEffectiveDir
      ? fallbackDirection
      : resolveTextFieldDirection({
          fallbackDirection,
          inputMode: props.inputMode,
          placeholder: props.placeholder,
          type: props.type,
          value: currentValue
        })
  };
}
