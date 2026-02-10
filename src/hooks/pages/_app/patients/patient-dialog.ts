import { useEffect, useMemo, useRef, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import type { AllergyResponse } from '@/api/allergies';
import { refetchNotifications } from '@/api/notifications';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import {
  createPatientFormSchema,
  type PatientFormSchema
} from '@/schemas/pages/_app/patients/patient-dialog';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

export type UsePatientDialogHook = ReturnType<typeof usePatientDialog>;

interface PatientData {
  patientId: string;
  patientName: string;
  patientPhone: string | null;
  patientGender: 'male' | 'female' | 'other' | null;
  patientDateOfBirth: string | null;
  currentAllergyIds?: string[];
}

interface PatientDialogOptions {
  patient?: PatientData | null;
  onSuccess?: () => void;
}

function splitFullName(
  fullName: string
): { firstName: string; lastName: string } | null {
  const trimmed = fullName.trim();
  if (!trimmed) return null;
  const parts = trimmed.split(/\s+/);
  const firstName = parts[0] ?? '';
  if (!firstName) return null;
  const lastName = parts.slice(1).join(' ') || firstName;
  return { firstName, lastName };
}

function ageToDateOfBirth(age: number): string {
  const now = new Date();
  const birthYear = now.getFullYear() - age;
  return `${birthYear}-01-01`;
}

function dateOfBirthToAge(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const birthDate = new Date(dateStr);
  if (Number.isNaN(birthDate.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }
  return age;
}

export function usePatientDialog(options?: PatientDialogOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAllergyIds, setSelectedAllergyIds] = useState<string[]>(
    options?.patient?.currentAllergyIds ?? []
  );
  const pendingCreateAllergyIdsRef = useRef<string[]>([]);
  const patientLimit = useSubscriptionLimit('patients');
  const isLimitReached = !patientLimit.allowed;
  const isEditMode = !!options?.patient;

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

  const originalPhone = options?.patient?.patientPhone ?? '';
  const formSchema = useMemo(
    () =>
      createPatientFormSchema(t, {
        allowUnchangedLegacyPhone: isEditMode,
        originalPhone
      }),
    [t, isEditMode, originalPhone]
  );

  const defaultFormValues = useMemo(() => {
    if (options?.patient) {
      return {
        name: options.patient.patientName,
        phone: options.patient.patientPhone ?? '',
        gender:
          options.patient.patientGender === 'other'
            ? null
            : options.patient.patientGender,
        age: dateOfBirthToAge(options.patient.patientDateOfBirth)
      };
    }
    return {
      name: '',
      phone: '',
      gender: null as 'male' | 'female' | null,
      age: null as number | null
    };
  }, [
    options?.patient?.patientName,
    options?.patient?.patientPhone,
    options?.patient?.patientGender,
    options?.patient?.patientDateOfBirth
  ]);

  const form = useForm({
    defaultValues: defaultFormValues as PatientFormSchema,
    validators: {
      onSubmit: formSchema
    },
    onSubmit: async ({ value }) => {
      const names = splitFullName(value.name);
      if (!names) {
        return {
          fields: {
            name: t('patients.patientDialog.validation.nameRequired')
          }
        };
      }

      const dateOfBirth =
        value.age != null ? ageToDateOfBirth(value.age) : null;

      if (isEditMode && options?.patient) {
        updatePatientMutation.mutate({
          patientId: options.patient.patientId,
          body: {
            firstName: names.firstName,
            lastName: names.lastName,
            phone: value.phone?.trim() || null,
            gender: value.gender ?? null,
            dateOfBirth
          }
        });

        assignAllergiesMutation.mutate({
          patientId: options.patient.patientId,
          body: { allergyIds: selectedAllergyIds }
        });

        setIsOpen(false);
        options?.onSuccess?.();
      } else {
        pendingCreateAllergyIdsRef.current = [...selectedAllergyIds];
        createPatientMutation.mutate({
          firstName: names.firstName,
          lastName: names.lastName,
          ...(value.phone?.trim() ? { phone: value.phone.trim() } : {}),
          ...(value.gender ? { gender: value.gender } : {}),
          ...(dateOfBirth ? { dateOfBirth } : {})
        });

        setIsOpen(false);
        setTimeout(() => {
          form.reset();
          setSelectedAllergyIds([]);
        }, 300);
      }
    }
  });

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (isEditMode) {
      form.update({ defaultValues: defaultFormValues as PatientFormSchema });
      form.reset();
      setSelectedAllergyIds(options?.patient?.currentAllergyIds ?? []);
    }
    // biome-ignore lint/correctness/useExhaustiveDependencies: intentional subset of deps
  }, [
    defaultFormValues,
    form,
    isOpen,
    isEditMode,
    options?.patient?.currentAllergyIds
  ]);

  const createPatientMutation = api.patients.hooks.useCreatePatient({
    onSuccess: (createdPatient) => {
      refetchNotifications(queryClient);
      const allergyIds = pendingCreateAllergyIdsRef.current;
      if (allergyIds.length > 0 && createdPatient.id) {
        assignAllergiesMutation.mutate({
          patientId: createdPatient.id,
          body: { allergyIds }
        });
      }
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSettled: () => {
      pendingCreateAllergyIdsRef.current = [];
    }
  });

  const updatePatientMutation = api.patients.hooks.useUpdatePatient({
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
  });

  const openDialog = () => {
    setIsOpen(true);
  };

  const closeDialog = () => {
    setIsOpen(false);
    setTimeout(() => {
      form.update({ defaultValues: defaultFormValues as PatientFormSchema });
      form.reset();
      if (!isEditMode) {
        setSelectedAllergyIds([]);
      }
    }, 300);
  };

  const isSubmitting = isEditMode
    ? updatePatientMutation.isPending || assignAllergiesMutation.isPending
    : createPatientMutation.isPending;

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    isSubmitting,
    isEditMode,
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
