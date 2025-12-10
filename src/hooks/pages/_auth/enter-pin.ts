import { useEffect, useRef } from 'react';

import {
  type EnterPinFormSchema,
  formSchema
} from '@/schemas/pages/_auth/enter-pin';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/enter-pin';

export type EnterPinHook = ReturnType<typeof useEnterPin>;

export function useEnterPin() {
  const form = useForm<EnterPinFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const pin = useWatch({ control: form.control, name: 'pin' });
  const isPinComplete = pin.length === 4;

  const onSubmit = form.handleSubmit((values) => {
    // eslint-disable-next-line no-console
    console.log(values.pin);
  });

  const pinLength = 4;

  return {
    form,
    onSubmit,
    pinLength,
    inputRef,
    isPinComplete
  };
}
