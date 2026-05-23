import { useEffect, useRef } from 'react';
import { useFormState } from 'react-hook-form';
import {
  buildFormFieldErrorSignature,
  collectFieldErrorEntries
} from '@/utils/common/form-error-tree';
import { hapticTap } from '@/utils/common/haptics';

export function useFormErrorHaptics(): void {
  const { errors, submitCount } = useFormState();
  const previousSignatureRef = useRef('');

  useEffect(() => {
    const entries = collectFieldErrorEntries(errors);
    const next = entries.length
      ? `${submitCount}:${buildFormFieldErrorSignature(entries)}`
      : '';
    if (next === previousSignatureRef.current) return;
    previousSignatureRef.current = next;
    if (next) hapticTap('medium');
  }, [errors, submitCount]);
}
