import { useEffect, useRef } from 'react';
import { useFormState } from 'react-hook-form';
import { buildFormSubmitErrorSignature } from '@/utils/common/form-error-tree';
import { hapticTap } from '@/utils/common/haptics';

export function useFormErrorHaptics(): void {
  const { errors, submitCount } = useFormState();
  const previousSignatureRef = useRef('');

  useEffect(() => {
    const signature = buildFormSubmitErrorSignature(errors, submitCount);
    if (signature === previousSignatureRef.current) return;
    previousSignatureRef.current = signature;
    if (signature) hapticTap('medium');
  }, [errors, submitCount]);
}
