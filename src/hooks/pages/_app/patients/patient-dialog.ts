import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/app-data';
import type { AllergyResponse } from '@/lib/domain-types/allergies';
import { expandIsraelPalestinePhoneForNationalInput } from '@/lib/common/normalize-israel-palestine-phone';
import { handleConvexError } from '@/lib/convex/errors';
import {
  type PatientFormSchema,
  createPatientFormSchema
} from '@/schemas/pages/_app/patients/patient-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@/lib/react-query-compat';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSubscriptionLimit } from '@/hooks/common/subscription-limit';
import {
  formatDateOnlyToISO,
  parseDateOnlyStringToLocalDate
} from '@/utils/common/date-format';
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
  patientDateOfBirth?: string | null;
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
  const patientDateOfBirth = patient?.patientDateOfBirth ?? null;
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAllergyIds, setSelectedAllergyIds] = useState<string[]>([]);
  const patientLimit = useSubscriptionLimit('patients');
  const isLimitReached = !patientLimit.allowed;
  const isEditMode = !!patientId;

  const allergiesQuery = api.allergies.hooks.useGetAllergies(undefined, {
    enabled: isOpen
  });
  const patientAllergiesQuery = api.allergies.hooks.useGetPatientAllergies(
    patientId ?? '',
    {
      enabled: isOpen && isEditMode && !!patientId
    }
  );
  const currentAllergyIds = useMemo(
    () =>
      patientAllergiesQuery.data?.data.map((allergy) => allergy.allergyId) ??
      patient?.currentAllergyIds ??
      [],
    [patient?.currentAllergyIds, patientAllergiesQuery.data?.data]
  );

  const assignAllergiesMutation = api.allergies.hooks.useAssignPatientAllergies({
    onError: (error) => {
      handleConvexError(error, { forceToast: true });
    }
  });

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
        phone: patientPhone
          ? expandIsraelPalestinePhoneForNationalInput(patientPhone)
          : '',
        gender: patientGender === 'other' ? null : patientGender,
        dentitionType: patientDentitionType,
        dateOfBirth: parseDateOnlyStringToLocalDate(patientDateOfBirth)
      };
    }

    return {
      name: '',
      phone: '',
      gender: null as 'male' | 'female' | null,
      dentitionType: 'adult' as const,
      dateOfBirth: null
    };
  }, [
    patientDateOfBirth,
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
    async (values: PatientFormSchema) => {
      const fullName = values.name;

      if (isEditMode && patientId) {
        const allergyIds = [...selectedAllergyIds];
        const optimisticAllergiesContext = await api.allergies.cacheUtils
          .onMutateAssignPatientAllergies(queryClient, patientId, {
            allergyIds
          })
          .catch(() => undefined);
        setIsOpen(false);
        updatePatientMutation.mutate(
          {
            patientId,
            body: {
              fullName,
              phone: values.phone?.trim() || null,
              gender: values.gender ?? null,
              dentitionType: values.dentitionType,
              dateOfBirth: values.dateOfBirth
                ? formatDateOnlyToISO(values.dateOfBirth)
                : null
            }
          },
          {
            onSuccess: () => {
              assignAllergiesMutation.mutate({
                patientId,
                body: { allergyIds }
              });
            },
            onError: (error) => {
              api.allergies.cacheUtils.onErrorPatientAllergy(
                queryClient,
                patientId,
                optimisticAllergiesContext
              );
              handleApiError(error);
            }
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
              : {}),
            ...(values.dateOfBirth
              ? { dateOfBirth: formatDateOnlyToISO(values.dateOfBirth) }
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
      queryClient,
      selectedAllergyIds,
      updatePatientMutation
    ]
  );

  const onSubmit = handleFormSubmit(submitHandler);

  const isSubmitting =
    createPatientMutation.isPending || updatePatientMutation.isPending;

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isEditMode,
    isSubmitting,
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
