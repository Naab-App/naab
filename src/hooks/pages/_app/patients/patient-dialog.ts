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
  patientDentitionType?: 'adult' | 'child';
  currentAllergyIds?: string[];
}

interface PatientDialogOptions {
  patient?: PatientData | null;
  onSuccess?: () => void;
}

export function usePatientDialog(options?: PatientDialogOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const patient = options?.patient ?? null;
  const patientId = patient?.patientId ?? null;
  const patientName = patient?.patientName ?? '';
  const patientPhone = patient?.patientPhone ?? '';
  const patientGender = patient?.patientGender ?? null;
  const patientDentitionType = patient?.patientDentitionType ?? 'adult';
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
        dentitionType: patientDentitionType
      };
    }

    return {
      name: '',
      phone: '',
      gender: null as 'male' | 'female' | null,
      dentitionType: 'adult' as const
    };
  }, [
    patientDentitionType,
    patientGender,
    patientId,
    patientName,
    patientPhone
  ]);

  const form = useForm<PatientFormSchema>({
    defaultValues: defaultFormValues,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const resetForm = form.reset;
  const setFormError = form.setError;
  const setFormFocus = form.setFocus;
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
      const fullName = values.name.trim();
      if (!fullName) {
        setFormError('name', {
          type: 'manual',
          message: t('patients.patientDialog.validation.nameRequired')
        });
        setFormFocus('name');

        return;
      }

      if (isEditMode && patientId) {
        const allergyIds = [...selectedAllergyIds];
        setIsOpen(false);
        updatePatientMutation.mutate(
          {
            patientId,
            body: {
              fullName,
              phone: values.phone?.trim() || null,
              gender: values.gender ?? null,
              dentitionType: values.dentitionType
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
            fullName,
            ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
            ...(values.gender ? { gender: values.gender } : {}),
            ...(values.dentitionType
              ? { dentitionType: values.dentitionType }
              : {})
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
      setFormFocus,
      t,
      updatePatientMutation
    ]
  );

  const onSubmit = handleFormSubmit(submitHandler);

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
