import { useEffect, useRef } from 'react';

import {
  type CreateClinicFormSchema,
  formSchema
} from '@/schemas/pages/_auth/create-clinic';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import {
  FORM_DEFAULT_VALUES,
  MOCK_PROFILE
} from '@/constants/pages/_auth/create-clinic';

export type CreateClinicHook = ReturnType<typeof useCreateClinic>;

export function useCreateClinic() {
  const form = useForm<CreateClinicFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const onSubmit = form.handleSubmit((values) => {
    // eslint-disable-next-line no-console
    console.log(values);
  });

  const clinicName =
    useWatch({ control: form.control, name: 'clinicName' }) || '';
  const isValid = form.formState.isValid && clinicName.length > 0;

  return {
    form,
    onSubmit,
    inputRef,
    isValid,
    profile: MOCK_PROFILE
  };
}
