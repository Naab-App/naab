import { useEffect, useMemo, useState } from 'react';

import { patients as patientsApi } from '@/api/patients';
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

  const formSchema = useMemo(() => createEditPatientFormSchema(t), [t]);

  const form = useForm<EditPatientDialogFormSchema>({
    defaultValues: {
      name: options.patientName,
      phone: options.patientPhone ?? '',
      gender: options.patientGender === 'other' ? null : options.patientGender,
      dateOfBirth: parseISODate(options.patientDateOfBirth)
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  // Update form when patient data changes
  useEffect(() => {
    form.reset({
      name: options.patientName,
      phone: options.patientPhone ?? '',
      gender: options.patientGender === 'other' ? null : options.patientGender,
      dateOfBirth: parseISODate(options.patientDateOfBirth)
    });
  }, [
    options.patientName,
    options.patientPhone,
    options.patientGender,
    options.patientDateOfBirth,
    form
  ]);

  const updatePatientMutation = patientsApi.useUpdatePatient({
    onSuccess: () => {
      setIsOpen(false);
      options.onSuccess?.();
    }
  });

  const openDialog = () => setIsOpen(true);

  const closeDialog = () => {
    setIsOpen(false);
    setTimeout(() => {
      form.reset({
        name: options.patientName,
        phone: options.patientPhone ?? '',
        gender:
          options.patientGender === 'other' ? null : options.patientGender,
        dateOfBirth: parseISODate(options.patientDateOfBirth)
      });
    }, 300);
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
    isSubmitting: updatePatientMutation.isPending
  };
}
