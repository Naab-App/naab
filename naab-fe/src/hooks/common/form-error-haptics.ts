import { useEffect, useRef } from 'react';
import {
  useFormState
} from 'react-hook-form';
import { collectFieldErrorEntries } from '@/utils/common/form-error-tree';
import { hapticTap } from '@/utils/common/haptics';

export function useFormErrorHaptics(): void {
  const { errors, submitCount } = useFormState();
  const previousErrorSignatureRef = useRef('');

  useEffect(() => {
    const errorSignature = collectFieldErrorEntries(errors)
      .map(
        (entry) =>
          `${entry.path}:${typeof entry.error.type === 'string' ? entry.error.type : ''}:${typeof entry.error.message === 'string' ? entry.error.message : ''}`
      )
      .sort()
      .join('|');
    const next = errorSignature ? `${submitCount}:${errorSignature}` : '';
    if (next === previousErrorSignatureRef.current) return;
    previousErrorSignatureRef.current = next;
    if (next) hapticTap('medium');
  }, [errors, submitCount]);
}
