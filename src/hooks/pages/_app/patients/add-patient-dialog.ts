import { useState } from 'react';

import { patients as patientsApi } from '@/api/patients';
import {
  type AddPatientDialogFormSchema,
  formSchema
} from '@/schemas/pages/_app/patients/add-patient-dialog';
import { handleApiError } from '@/utils/common/handle-api-error';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

export type UseAddPatientDialogHook = ReturnType<typeof useAddPatientDialog>;

function splitFullName(
  fullName: string
): { firstName: string; lastName: string } | null {
  const trimmed = fullName.trim();
  if (!trimmed) return null;
  const parts = trimmed.split(/\s+/);
  const firstName = parts[0] ?? '';
  const lastName = parts.slice(1).join(' ') || firstName;
  if (!firstName) return null;
  return { firstName, lastName };
}

export function useAddPatientDialog() {
  const [isOpen, setIsOpen] = useState(false);

  const form = useForm<AddPatientDialogFormSchema>({
    defaultValues: {
      name: '',
      phone: ''
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createPatientMutation = patientsApi.useCreatePatient({
    onSuccess: () => {
      setIsOpen(false);
      form.reset();
    }
  });

  const openDialog = () => setIsOpen(true);

  const closeDialog = () => {
    setIsOpen(false);
    form.reset();
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const names = splitFullName(values.name);
    if (!names) {
      form.setError('name', {
        type: 'manual',
        message: 'Invalid name format'
      });
      return;
    }

    try {
      await createPatientMutation.mutateAsync({
        firstName: names.firstName,
        lastName: names.lastName,
        ...(values.phone?.trim() ? { phone: values.phone.trim() } : {})
      });
    } catch (error) {
      handleApiError(error);
    }
  });

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting: createPatientMutation.isPending
  };
}


