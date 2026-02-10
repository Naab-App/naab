import { useMemo, useRef, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import type { AllergyResponse } from '@/api/allergies';
import { refetchNotifications } from '@/api/notifications';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import {
  type AddPatientDialogFormSchema,
  createAddPatientFormSchema
} from '@/schemas/pages/_app/patients/add-patient-dialog';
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

function ageToDateOfBirth(age: string | undefined): Date | null {
  if (!age || age.trim() === '') return null;
  const ageNum = Number(age);
  if (Number.isNaN(ageNum) || ageNum < 0) return null;
  const today = new Date();
  const birthYear = today.getFullYear() - ageNum;
  return new Date(birthYear, 0, 1);
}

export function useAddPatientDialog() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAllergyIds, setSelectedAllergyIds] = useState<string[]>([]);
  const pendingAllergyIdsRef = useRef<string[]>([]);
  const patientLimit = useSubscriptionLimit('patients');
  const isLimitReached = !patientLimit.allowed;

  const allergiesQuery = api.allergies.hooks.useGetAllergies({
    enabled: isOpen
  });
  const assignAllergiesMutation =
    api.allergies.hooks.useAssignPatientAllergies({
      onError: (error) => {
        toast.error(getApiErrorMessage(error));
      }
    });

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

  const defaultValues: AddPatientDialogFormSchema = {
    name: '',
    age: '',
    phone: '',
    gender: null,
    dateOfBirth: null
  };

  const form = useForm({
    defaultValues,
    validators: {
      onSubmit: formSchema
    },
    onSubmit: async ({ value }) => {
      const names = splitFullName(value.name);
      if (!names) {
        return {
          fields: { name: 'Invalid name format' }
        };
      }

      const dateOfBirth = value.dateOfBirth ?? ageToDateOfBirth(value.age);
      pendingAllergyIdsRef.current = [...selectedAllergyIds];

      createPatientMutation.mutate({
        firstName: names.firstName,
        lastName: names.lastName,
        ...(value.phone?.trim() ? { phone: value.phone.trim() } : {}),
        ...(value.gender ? { gender: value.gender } : {}),
        ...(dateOfBirth ? { dateOfBirth: formatDateToISO(dateOfBirth) } : {})
      });

      setIsOpen(false);
      setTimeout(() => {
        form.reset();
        setSelectedAllergyIds([]);
      }, 300);
    }
  });

  const createPatientMutation = api.patients.hooks.useCreatePatient({
    onSuccess: (data) => {
      refetchNotifications(queryClient);
      const allergyIds = pendingAllergyIdsRef.current;
      if (allergyIds.length > 0 && data?.id) {
        assignAllergiesMutation.mutate({
          patientId: data.id,
          body: { allergyIds }
        });
      }
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSettled: () => {
      pendingAllergyIdsRef.current = [];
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

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    isSubmitting: createPatientMutation.isPending,
    patientLimit,
    isLimitReached,
    allergies: {
      all: allAllergies,
      danger: dangerAllergies,
      normal: normalAllergies,
      selectedIds: selectedAllergyIds,
      setSelectedIds: setSelectedAllergyIds,
      isLoading: allergiesQuery.isLoading
    }
  };
}
