import { useEffect, useMemo, useState } from 'react';

import { api } from '@/api';
import type { AllergyResponse } from '@/api/allergies';
import { refetchNotifications } from '@/api/notifications';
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
  handleFormApiError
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
  if (isNaN(birthDate.getTime())) return null;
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
  const patientLimit = useSubscriptionLimit('patients');
  const isLimitReached = !patientLimit.allowed;
  const isEditMode = !!options?.patient;

  const allergiesQuery = api.allergies.hooks.useGetAllergies({
    enabled: isOpen
  });

  const assignAllergiesMutation =
    api.allergies.hooks.useAssignPatientAllergies();

  const allAllergies: AllergyResponse[] = allergiesQuery.data?.data ?? [];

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

  const form = useForm<PatientFormSchema>({
    defaultValues: defaultFormValues,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const currentAllergyIdsKey = (options?.patient?.currentAllergyIds ?? []).join(',');

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (isEditMode) {
      form.reset(defaultFormValues);
      setSelectedAllergyIds(options?.patient?.currentAllergyIds ?? []);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultFormValues, form, isOpen, isEditMode, currentAllergyIdsKey]);

  const createPatientMutation = api.patients.hooks.useCreatePatient({
    onSuccess: () => {
      refetchNotifications(queryClient);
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

  const openDialog = () => setIsOpen(true);

  const closeDialog = () => {
    setIsOpen(false);
    setTimeout(() => {
      form.reset(defaultFormValues);
      if (!isEditMode) {
        setSelectedAllergyIds([]);
      }
    }, 300);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const names = splitFullName(values.name);
    if (!names) {
      form.setError('name', {
        type: 'manual',
        message: t('patients.patientDialog.validation.nameRequired')
      });
      return;
    }

    const dateOfBirth =
      values.age != null ? ageToDateOfBirth(values.age) : null;

    if (isEditMode && options?.patient) {
      try {
        await updatePatientMutation.mutateAsync({
          patientId: options.patient.patientId,
          body: {
            firstName: names.firstName,
            lastName: names.lastName,
            phone: values.phone?.trim() || null,
            gender: values.gender ?? null,
            dateOfBirth
          }
        });

        await assignAllergiesMutation.mutateAsync({
          patientId: options.patient.patientId,
          body: { allergyIds: selectedAllergyIds }
        });
      } catch (error) {
        handleFormApiError(error, form);
      }
    } else {
      try {
        const created = await createPatientMutation.mutateAsync({
          firstName: names.firstName,
          lastName: names.lastName,
          ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
          ...(values.gender ? { gender: values.gender } : {}),
          ...(dateOfBirth ? { dateOfBirth } : {})
        });

        if (selectedAllergyIds.length > 0 && created.id) {
          await assignAllergiesMutation.mutateAsync({
            patientId: created.id,
            body: { allergyIds: selectedAllergyIds }
          });
        }

        setIsOpen(false);
        setTimeout(() => {
          form.reset(defaultFormValues);
          setSelectedAllergyIds([]);
        }, 300);
      } catch (error) {
        handleFormApiError(error, form);
      }
    }
  });

  const isSubmitting = isEditMode
    ? updatePatientMutation.isPending || assignAllergiesMutation.isPending
    : createPatientMutation.isPending;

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
