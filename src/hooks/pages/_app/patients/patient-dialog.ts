import { useCallback, useEffect, useMemo, useState } from 'react';
import { expandIsraelPalestinePhoneForNationalInput } from '@/lib/common/normalize-israel-palestine-phone';
import type { AllergyResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { handleConvexError } from '@/lib/convex/errors';
import {
  type PatientFormSchema,
  createPatientFormSchema
} from '@/schemas/pages/_app/patients/patient-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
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
  patientDateOfBirth?: string | null;
  currentAllergyIds?: string[];
}

interface PatientDialogOptions {
  patient?: PatientData | null;
  onSuccess?: () => void;
}

export function usePatientDialog(options?: PatientDialogOptions) {
  const { t } = useTranslation();
  const patient = options?.patient ?? null;
  const patientId = patient?.patientId ?? null;
  const patientName = patient?.patientName ?? '';
  const patientPhone = patient?.patientPhone ?? '';
  const patientGender = patient?.patientGender ?? null;
  const patientDateOfBirth = patient?.patientDateOfBirth ?? null;
  const [isOpen, setIsOpen] = useState(false);
  const [isWorking, setIsWorking] = useState(false);

  const activeClinic = useQuery(convexApi.clinics.getActive, {});
  const clinicId = activeClinic?.id;

  const fullPatientQuery = patientsHooks.useGetPatient(patientId ?? '', {
    enabled: isOpen && !!patientId,
    staleWhileRevalidate: true
  });
  const fullPatient = fullPatientQuery.data;

  const [selectedAllergyIds, setSelectedAllergyIds] = useState<string[]>([]);
  const isEditMode = !!patientId;

  const allergiesList = useQuery(
    convexApi.allergies.list,
    isOpen && clinicId ? { clinicId } : 'skip'
  );

  const patientAllergiesList = useQuery(
    convexApi.patientAllergies.listForPatient,
    isOpen && isEditMode && patientId && clinicId
      ? { clinicId, patientId }
      : 'skip'
  );

  const currentAllergyIds = useMemo(
    () =>
      patientAllergiesList?.data.map((allergy) => allergy.allergyId) ??
      patient?.currentAllergyIds ??
      [],
    [patient?.currentAllergyIds, patientAllergiesList?.data]
  );

  const assignAllergiesMutation = useMutation(
    convexApi.patientAllergies.setForPatient
  );

  const allAllergies = useMemo<AllergyResponse[]>(
    () => allergiesList?.data ?? [],
    [allergiesList?.data]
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
      const name = fullPatient?.fullName ?? patientName;
      const phoneRaw = fullPatient?.phone ?? patientPhone;
      const gender = fullPatient?.gender ?? patientGender;
      return {
        name,
        phone: phoneRaw
          ? expandIsraelPalestinePhoneForNationalInput(phoneRaw)
          : '',
        gender: gender === 'other' || gender === null ? null : gender,
        dateOfBirth: parseDateOnlyStringToLocalDate(
          fullPatient?.dateOfBirth ?? patientDateOfBirth
        )
      };
    }

    return {
      name: '',
      phone: '',
      gender: null as 'male' | 'female' | null,
      dateOfBirth: null
    };
  }, [
    fullPatient,
    patientDateOfBirth,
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

  const createPatientMutation = patientsHooks.useCreatePatient();
  const updatePatientMutation = patientsHooks.useUpdatePatient();

  const openDialog = useCallback(() => setIsOpen(true), []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const submitHandler = useCallback(
    async (values: PatientFormSchema) => {
      const fullName = values.name;

      if (!clinicId) {
        toast.error(getApiErrorMessage(new Error('No active clinic')));
        return;
      }

      if (isEditMode && patientId) {
        const allergyIds = [...selectedAllergyIds];
        setIsOpen(false);
        setIsWorking(true);
        try {
          await updatePatientMutation.mutateAsync({
            patientId,
            body: {
              fullName,
              phone: values.phone?.trim() || null,
              gender: values.gender ?? null,
              dateOfBirth: values.dateOfBirth
                ? formatDateOnlyToISO(values.dateOfBirth)
                : null
            }
          });
          try {
            await assignAllergiesMutation({
              clinicId,
              patientId,
              allergyIds
            });
          } catch (assignError) {
            handleConvexError(assignError, { forceToast: true });
          }
          options?.onSuccess?.();
        } catch (error) {
          handleApiError(error);
        } finally {
          setIsWorking(false);
        }
      } else {
        const allergyIdsToAssign = [...selectedAllergyIds];

        setIsOpen(false);
        setIsWorking(true);
        try {
          const created = await createPatientMutation.mutateAsync({
            fullName,
            ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
            ...(values.gender ? { gender: values.gender } : {}),
            ...(values.dateOfBirth
              ? { dateOfBirth: formatDateOnlyToISO(values.dateOfBirth) }
              : {})
          });
          if (allergyIdsToAssign.length > 0 && created.id) {
            try {
              await assignAllergiesMutation({
                clinicId,
                patientId: created.id,
                allergyIds: allergyIdsToAssign
              });
            } catch (assignError) {
              handleConvexError(assignError, { forceToast: true });
            }
          }
        } catch (error) {
          toast.error(getApiErrorMessage(error));
        } finally {
          setIsWorking(false);
        }
      }
    },
    [
      assignAllergiesMutation,
      clinicId,
      createPatientMutation,
      isEditMode,
      options,
      patientId,
      selectedAllergyIds,
      updatePatientMutation
    ]
  );

  const onSubmit = handleFormSubmit(submitHandler);

  const isSubmitting = isWorking;

  const allergiesIsLoading =
    isOpen && !!clinicId && allergiesList === undefined;

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isEditMode,
    isSubmitting,
    allergies: {
      all: allAllergies,
      danger: dangerAllergies,
      normal: normalAllergies,
      selectedIds: selectedAllergyIds,
      setSelectedIds: setSelectedAllergyIds,
      isLoading: allergiesIsLoading
    }
  };
}
