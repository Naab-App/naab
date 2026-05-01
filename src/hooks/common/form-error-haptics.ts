import { useEffect, useRef } from 'react';
import {
  type FieldErrors,
  type FieldValues,
  useFormState
} from 'react-hook-form';
import { collectFieldErrorEntries } from '@/utils/common/form-error-tree';
import { hapticTap } from '@/utils/common/haptics';

function getFormErrorSignature(errors: FieldErrors<FieldValues>): string {
  return collectFieldErrorEntries(errors)
    .map((entry) => {
      const message =
        typeof entry.error.message === 'string' ? entry.error.message : '';
      const type = typeof entry.error.type === 'string' ? entry.error.type : '';

      return `${entry.path}:${type}:${message}`;
    })
    .sort()
    .join('|');
}

export function useFormErrorHaptics(): void {
  const { errors, submitCount } = useFormState();
  const previousErrorSignatureRef = useRef('');

  useEffect(() => {
    const errorSignature = getFormErrorSignature(errors);

    if (!errorSignature) {
      previousErrorSignatureRef.current = '';

      return;
    }

    const nextErrorSignature = `${submitCount}:${errorSignature}`;
    if (nextErrorSignature === previousErrorSignatureRef.current) {
      return;
    }

    previousErrorSignatureRef.current = nextErrorSignature;
    hapticTap('medium');
  }, [errors, submitCount]);
}
