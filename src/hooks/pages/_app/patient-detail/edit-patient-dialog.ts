import { useEffect, useMemo, useState } from 'react';

import { api } from '@/api';
import type { AllergyResponse } from '@/api/allergies';
import {
  type EditPatientDialogFormSchema,
  createEditPatientFormSchema
} from '@/schemas/pages/_app/patient-detail/edit-patient-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { handleFormApiError } from '@/utils/common/handle-api-error';

export type UseEditPatientDialogHook = ReturnType<typeof useEditPatientDialog>;

interface EditPatientDialogOptions {
  patientId: string;
  patientName: string;
  patientPhone: string | null;
  patientGender: 'male' | 'female' | 'other' | null;
  patientDateOfBirth: string | null;
  currentAllergyIds?: string[];
  onSuccess?: () => void;
}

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

function formatDateToISO(date: Date | null | undefined): string | undefined {
  if (!date) return undefined;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseISODate(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return null;
  return date;
}

export function useEditPatientDialog(options: EditPatientDialogOptions) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAllergyIds, setSelectedAllergyIds] = useState<string[]>(
    options.currentAllergyIds ?? []
  );

  const allergiesQuery = api.allergies.hooks.useGetAllergies({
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

  const formSchema = useMemo(() => createEditPatientFormSchema(t), [t]);
  const defaultFormValues = useMemo(
    () => ({
      name: options.patientName,
      phone: options.patientPhone ?? '',
      gender: options.patientGender === 'other' ? null : options.patientGender,
      dateOfBirth: parseISODate(options.patientDateOfBirth)
    }),
    [
      options.patientName,
      options.patientPhone,
      options.patientGender,
      options.patientDateOfBirth
    ]
  );

  const form = useForm<EditPatientDialogFormSchema>({
    defaultValues: defaultFormValues,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    form.reset(defaultFormValues);
    setSelectedAllergyIds(options.currentAllergyIds ?? []);
  }, [defaultFormValues, form, isOpen, options.currentAllergyIds]);

  const updatePatientMutation = api.patients.hooks.useUpdatePatient({
    onSuccess: () => {
      setIsOpen(false);
      options.onSuccess?.();
    }
  });

  const openDialog = () => setIsOpen(true);

  const closeDialog = () => {
    setIsOpen(false);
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
      await updatePatientMutation.mutateAsync({
        patientId: options.patientId,
        body: {
          firstName: names.firstName,
          lastName: names.lastName,
          phone: values.phone?.trim() || null,
          gender: values.gender ?? null,
          dateOfBirth: formatDateToISO(values.dateOfBirth) ?? null
        }
      });

      await assignAllergiesMutation.mutateAsync({
        patientId: options.patientId,
        body: { allergyIds: selectedAllergyIds },
      });
    } catch (error) {
      handleFormApiError(error, form);
    }
  });

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting: updatePatientMutation.isPending || assignAllergiesMutation.isPending,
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
