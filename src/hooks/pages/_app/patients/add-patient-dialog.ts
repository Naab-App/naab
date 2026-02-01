import { useMemo, useState } from 'react';

import { refetchNotifications } from '@/api/notifications';
import { patients as patientsApi } from '@/api/patients';
import {
  type AddPatientDialogFormSchema,
  createAddPatientFormSchema
} from '@/schemas/pages/_app/patients/add-patient-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

export type UseAddPatientDialogHook = ReturnType<typeof useAddPatientDialog>;

function splitFullName(
  fullName: string
): { firstName: string; lastName: string } | null {
  const trimmed = fullName.trim();
  if (!trimmed) return null;
  const parts = trimmed.split(/\s+/);
  const firstName = parts[0] ?? '';
  if (!firstName) return null;
  const lastName = parts.slice(1).join(' ');
  return { firstName, lastName };
}

export function useAddPatientDialog() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const patientLimit = useSubscriptionLimit('patients');
  const isLimitReached = !patientLimit.allowed;

  const formSchema = useMemo(() => createAddPatientFormSchema(t), [t]);

  const form = useForm<AddPatientDialogFormSchema>({
    defaultValues: {
      name: '',
      phone: '',
      gender: null
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createPatientMutation = patientsApi.useCreatePatient({
    onSuccess: () => {
      refetchNotifications(queryClient);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
  });

  const openDialog = () => setIsOpen(true);

  const closeDialog = () => {
    setIsOpen(false);
    setTimeout(() => form.reset(), 300);
  };

  const onSubmit = form.handleSubmit((values) => {
    const names = splitFullName(values.name);
    if (!names) {
      form.setError('name', {
        type: 'manual',
        message: 'Invalid name format'
      });
      return;
    }

    createPatientMutation.mutate({
      firstName: names.firstName,
      lastName: names.lastName,
      ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
      ...(values.gender ? { gender: values.gender } : {})
    });

    setIsOpen(false);
    setTimeout(() => form.reset(), 300);
  });

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting: createPatientMutation.isPending,
    patientLimit,
    isLimitReached
  };
}
