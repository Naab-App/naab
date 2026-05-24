import type {
  TextDirection,
  TextFieldValue
} from '@/@types/common/utils/resolve-text-field-direction';
import { useDirection } from '@/hooks/common/direction';
import { resolveAutoFocus } from '@/utils/common/can-auto-focus';
import {
  normalizeTextFieldValue,
  resolveTextFieldDirection
} from '@/utils/common/resolve-text-field-direction';

interface UseTextFieldStateProps {
  value: TextFieldValue;
  preferredDir?: TextDirection;
  ignoreEffectiveDir?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
  type?: string;
  inputMode?: string;
}

export function useTextFieldState(props: UseTextFieldStateProps) {
  const documentDirection = useDirection();
  const fallbackDirection = props.preferredDir ?? documentDirection;
  const currentValue = normalizeTextFieldValue(props.value);

  return {
    currentValue,
    hasValue: currentValue.length > 0,
    resolvedAutoFocus: resolveAutoFocus(!!props.autoFocus),
    resolvedDir: resolveTextFieldDirection({
      fallbackDirection,
      ignoreEffectiveDir: props.ignoreEffectiveDir,
      inputMode: props.inputMode,
      placeholder: props.placeholder,
      type: props.type,
      value: currentValue
    })
  };
}
