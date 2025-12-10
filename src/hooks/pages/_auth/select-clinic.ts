import {
  type SelectClinicFormSchema,
  formSchema
} from '@/schemas/pages/_auth/select-clinic';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import {
  CLINICS,
  FORM_DEFAULT_VALUES
} from '@/constants/pages/_auth/select-clinic';

export type SelectClinicHook = ReturnType<typeof useSelectClinic>;

export function useSelectClinic() {
  const form = useForm<SelectClinicFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const onSubmit = form.handleSubmit((values) => {
    // eslint-disable-next-line no-console
    console.log(values.clinicId);
  });

  return {
    form,
    onSubmit,
    clinics: CLINICS
  };
}
