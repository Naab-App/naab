import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/api';
import type { AllergyResponse } from '@/api/allergies/types';
import {
  type PatientFormSchema,
  createPatientFormSchema
} from '@/schemas/pages/_app/patients/patient-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import {
  getApiErrorMessage,
  handleApiError
} from '@/utils/common/handle-api-error';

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
  const patient = options?.patient ?? null;
  const patientId = patient?.patientId ?? null;
  const patientName = patient?.patientName ?? '';
  const patientPhone = patient?.patientPhone ?? '';
  const patientGender = patient?.patientGender ?? null;
  const patientDateOfBirth = patient?.patientDateOfBirth ?? null;
  const currentAllergyIds = useMemo(
    () => patient?.currentAllergyIds ?? [],
    [patient?.currentAllergyIds]
  );
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAllergyIds, setSelectedAllergyIds] =
    useState<string[]>(currentAllergyIds);
  const patientLimit = useSubscriptionLimit('patients');
  const isLimitReached = !patientLimit.allowed;
  const isEditMode = !!patientId;

  const allergiesQuery = api.allergies.hooks.useGetAllergies(undefined, {
    enabled: isOpen
  });

  const assignAllergiesMutation =
    api.allergies.hooks.useAssignPatientAllergies();

  const allAllergies = useMemo<AllergyResponse[]>(
    () => allergiesQuery.data?.data ?? [],
    [allergiesQuery.data?.data]
  );

  const dangerAllergies = useMemo(
    () => allAllergies.filter((a) => a.dangerLevel === 'danger'),
    [allAllergies]
  );
  const normalAllergies = useMemo(
    () => allAllergies.filter((a) => a.dangerLevel === 'normal'),
    [allAllergies]
  );

  const formSchema = useMemo(() => createPatientFormSchema(t), [t]);

  const defaultFormValues = useMemo(() => {
    if (patientId) {
      return {
        name: patientName,
        phone: patientPhone,
        gender: patientGender === 'other' ? null : patientGender,
        age: dateOfBirthToAge(patientDateOfBirth)
      };
    }

    return {
      name: '',
      phone: '',
      gender: null as 'male' | 'female' | null,
      age: null as number | null
    };
  }, [patientDateOfBirth, patientGender, patientId, patientName, patientPhone]);

  const form = useForm<PatientFormSchema>({
    defaultValues: defaultFormValues,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const resetForm = form.reset;
  const setFormError = form.setError;
  const handleFormSubmit = form.handleSubmit;

  useEffect(() => {
    if (!isOpen) return;

    resetForm(defaultFormValues);
    if (isEditMode) {
      setSelectedAllergyIds((prev) => {
        if (
          prev.length === currentAllergyIds.length &&
          prev.every((id, index) => id === currentAllergyIds[index])
        ) {
          return prev;
        }

        return [...currentAllergyIds];
      });
    } else {
      setSelectedAllergyIds([]);
    }
  }, [currentAllergyIds, defaultFormValues, isEditMode, isOpen, resetForm]);

  const createPatientMutation = api.patients.hooks.useCreatePatient({
    onSuccess: () => {
      api.notifications.cacheUtils.refetchNotifications(queryClient);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
  });

  const updatePatientMutation = api.patients.hooks.useUpdatePatient({
    onSuccess: () => {
      setIsOpen(false);
      options?.onSuccess?.();
    }
  });

  const openDialog = useCallback(() => setIsOpen(true), []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const submitHandler = useCallback(
    (values: PatientFormSchema) => {
      const names = splitFullName(values.name);
      if (!names) {
        setFormError('name', {
          type: 'manual',
          message: t('patients.patientDialog.validation.nameRequired')
        });

        return;
      }

      const dateOfBirth =
        values.age != null ? ageToDateOfBirth(values.age) : null;

      if (isEditMode && patientId) {
        const allergyIds = [...selectedAllergyIds];
        setIsOpen(false);
        updatePatientMutation.mutate(
          {
            patientId,
            body: {
              firstName: names.firstName,
              lastName: names.lastName,
              phone: values.phone?.trim() || null,
              gender: values.gender ?? null,
              dateOfBirth
            }
          },
          {
            onSuccess: () => {
              assignAllergiesMutation.mutate({
                patientId,
                body: { allergyIds }
              });
            },
            onError: (error) => handleApiError(error)
          }
        );
      } else {
        const allergyIdsToAssign = [...selectedAllergyIds];

        setIsOpen(false);
        createPatientMutation.mutate(
          {
            firstName: names.firstName,
            lastName: names.lastName,
            ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
            ...(values.gender ? { gender: values.gender } : {}),
            ...(dateOfBirth ? { dateOfBirth } : {})
          },
          {
            onSuccess: (created) => {
              if (allergyIdsToAssign.length === 0 || !created.id) {
                return;
              }

              assignAllergiesMutation.mutate({
                patientId: created.id,
                body: { allergyIds: allergyIdsToAssign }
              });
            }
          }
        );
      }
    },
    [
      assignAllergiesMutation,
      createPatientMutation,
      isEditMode,
      patientId,
      selectedAllergyIds,
      setFormError,
      t,
      updatePatientMutation
    ]
  );

  const onSubmit = useCallback(
    () => handleFormSubmit(submitHandler),
    [handleFormSubmit, submitHandler]
  );

  const isSubmitting = isEditMode
    ? updatePatientMutation.isPending || assignAllergiesMutation.isPending
    : false;

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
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
