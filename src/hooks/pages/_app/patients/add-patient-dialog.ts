import { useMemo, useState } from 'react';

import { api } from '@/api';
import type { AllergyResponse } from '@/api/allergies';
import { refetchNotifications } from '@/api/notifications';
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

function formatDateToISO(date: Date | null | undefined): string | undefined {
  if (!date) return undefined;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function useAddPatientDialog() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAllergyIds, setSelectedAllergyIds] = useState<string[]>([]);
  const patientLimit = useSubscriptionLimit('patients');
  const isLimitReached = !patientLimit.allowed;

  const allergiesQuery = api.allergies.hooks.useGetAllergies(undefined, {
    enabled: isOpen,
  });
  const assignAllergiesMutation = api.allergies.hooks.useAssignPatientAllergies();

  const allAllergies: AllergyResponse[] = allergiesQuery.data?.data ?? [];
  const dangerAllergies = useMemo(
    () => allAllergies.filter((a) => a.dangerLevel === 'danger'),
    [allAllergies]
  );
  const normalAllergies = useMemo(
    () => allAllergies.filter((a) => a.dangerLevel === 'normal'),
    [allAllergies]
  );

  const formSchema = useMemo(() => createAddPatientFormSchema(t), [t]);

  const form = useForm<AddPatientDialogFormSchema>({
    defaultValues: {
      name: '',
      phone: '',
      gender: null,
      dateOfBirth: null
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createPatientMutation = api.patients.hooks.useCreatePatient({
    onSuccess: async (data) => {
      refetchNotifications(queryClient);
      if (selectedAllergyIds.length > 0 && data?.id) {
        try {
          await assignAllergiesMutation.mutateAsync({
            patientId: data.id,
            body: { allergyIds: selectedAllergyIds },
          });
        } catch {
          void 0;
        }
      }
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
  });

  const openDialog = () => setIsOpen(true);

  const closeDialog = () => {
    setIsOpen(false);
    setTimeout(() => {
      form.reset();
      setSelectedAllergyIds([]);
    }, 300);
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
      ...(values.gender ? { gender: values.gender } : {}),
      ...(values.dateOfBirth
        ? { dateOfBirth: formatDateToISO(values.dateOfBirth) }
        : {})
    });

    setIsOpen(false);
    setTimeout(() => {
      form.reset();
      setSelectedAllergyIds([]);
    }, 300);
  });

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting: createPatientMutation.isPending,
    patientLimit,
    isLimitReached,
    allergies: {
      all: allAllergies,
      danger: dangerAllergies,
      normal: normalAllergies,
      selectedIds: selectedAllergyIds,
      setSelectedIds: setSelectedAllergyIds,
      isLoading: allergiesQuery.isLoading,
    },
  };
}
