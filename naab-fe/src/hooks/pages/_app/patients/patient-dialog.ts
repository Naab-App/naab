import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { hooks as allergiesHooks } from '@/lib/convex/data/allergies';
import type { AllergyResponse } from '@/lib/convex/data/allergies/types';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import type { CreatePatientResponse } from '@/lib/convex/data/patients/types';
import { getErrorMessage, handleError } from '@/lib/errors';
import {
  type PatientFormSchema,
  createPatientFormSchema
} from '@/schemas/pages/_app/patients/patient-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import type { PatientGender } from '@naab/shared/clinical';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { expandIsraelPalestinePhoneForNationalInput } from '@/utils/common/normalize-israel-palestine-phone';

export type UsePatientDialogHook = ReturnType<typeof usePatientDialog>;

interface PatientDialogPatientData {
  patientId: string;
  patientName: string;
  patientPhone: string | null;
  patientGender: PatientGender | null;
  patientDateOfBirth?: string | null;
  currentAllergyIds?: string[];
}

interface PatientDialogOptions {
  patient?: PatientDialogPatientData | null;
  onSuccess?: () => void;
  onCreateSuccess?: (patient: CreatePatientResponse) => void;
}

export function usePatientDialog(options?: PatientDialogOptions) {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const patient = options?.patient ?? null;
  const onSuccess = options?.onSuccess;
  const onCreateSuccess = options?.onCreateSuccess;
  const patientId = patient?.patientId ?? null;
  const patientName = patient?.patientName ?? '';
  const patientPhone = patient?.patientPhone ?? '';
  const patientGender = patient?.patientGender ?? null;
  const patientDateOfBirth = patient?.patientDateOfBirth ?? null;
  const [isOpen, setIsOpen] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const permissionCloseToastShownRef = useRef(false);

  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const clinicId = activeClinic?.id;

  const fullPatientQuery = patientsHooks.useGetPatient(patientId ?? '', {
    enabled: isOpen && !!patientId
  });
  const fullPatient = fullPatientQuery.data;

  const [selectedAllergyIds, setSelectedAllergyIds] = useState<string[]>([]);
  const isEditMode = !!patientId;
  const canCreatePatients =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENTS_CREATE);
  const canUpdatePatients =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENTS_UPDATE);
  const hasRequiredPermission = isEditMode
    ? canUpdatePatients
    : canCreatePatients;

  const allergiesList = allergiesHooks.useGetAllergies(undefined, {
    enabled: isOpen && !!clinicId
  });

  const patientAllergiesList = allergiesHooks.useGetPatientAllergies(
    patientId ?? '',
    {
      enabled: isOpen && isEditMode && !!patientId && !!clinicId
    }
  );

  const currentAllergyIds = useMemo(
    () =>
      patientAllergiesList.data?.data.map((allergy) => allergy.allergyId) ??
      patient?.currentAllergyIds ??
      [],
    [patient?.currentAllergyIds, patientAllergiesList.data?.data]
  );

  const assignAllergiesMutation = allergiesHooks.useSetPatientAllergies();
  const assignAllergies = assignAllergiesMutation.mutateAsync;

  const allAllergies = useMemo<AllergyResponse[]>(
    () => allergiesList.data?.data ?? [],
    [allergiesList.data?.data]
  );

  const dangerAllergies = useMemo(
    () => allAllergies.filter((a) => a.dangerLevel === 'danger'),
    [allAllergies]
  );
  const normalAllergies = useMemo(
    () => allAllergies.filter((a) => a.dangerLevel === 'normal'),
    [allAllergies]
  );

  const formSchema = useMemo(
    () =>
      createPatientFormSchema(t, {
        allowUnchangedLegacyPhone: Boolean(patientId),
        originalPhone: fullPatient?.phone ?? patientPhone ?? null
      }),
    [t, patientId, fullPatient?.phone, patientPhone]
  );

  const defaultFormValues = useMemo(() => {
    if (patientId) {
      const name = fullPatient?.fullName ?? patientName;
      const phoneRaw = fullPatient?.phone ?? patientPhone;
      const gender = fullPatient?.gender ?? patientGender;
      const dateOfBirth =
        fullPatient?.dateOfBirth ?? patientDateOfBirth ?? null;

      return {
        name,
        phone: phoneRaw
          ? expandIsraelPalestinePhoneForNationalInput(phoneRaw)
          : '',
        gender: gender === 'other' || gender === null ? null : gender,
        dateOfBirth
      };
    }

    return {
      name: '',
      phone: '',
      gender: null as 'male' | 'female' | null,
      dateOfBirth: null as string | null
    };
  }, [
    fullPatient,
    patientDateOfBirth,
    patientGender,
    patientId,
    patientName,
    patientPhone
  ]);

  const form = useAppForm<PatientFormSchema>({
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
  const updatePatientWithAllergiesMutation =
    patientsHooks.useUpdatePatientWithAllergies();
  const createPatient = createPatientMutation.mutateAsync;
  const updatePatientWithAllergies =
    updatePatientWithAllergiesMutation.mutateAsync;

  const openDialog = useCallback(() => setIsOpen(true), []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      permissionCloseToastShownRef.current = false;

      return;
    }
    if (!permissions.isPermissionsReady) {
      return;
    }
    if (hasRequiredPermission) {
      permissionCloseToastShownRef.current = false;

      return;
    }

    closeDialog();
    if (!permissionCloseToastShownRef.current) {
      permissionCloseToastShownRef.current = true;
      toast.error(
        t(
          isEditMode
            ? 'patients.patientDialog.editPermissionLostToast'
            : 'patients.patientDialog.createPermissionLostToast'
        )
      );
    }
  }, [
    closeDialog,
    hasRequiredPermission,
    isEditMode,
    isOpen,
    permissions.isPermissionsReady,
    t
  ]);

  const submitHandler = useCallback(
    async (values: PatientFormSchema) => {
      const fullName = values.name;
      const dateOfBirth = values.dateOfBirth ?? null;

      if (!clinicId) {
        toast.error(getErrorMessage(new Error('No active clinic')));

        return;
      }

      if (permissions.isPermissionsReady && !hasRequiredPermission) {
        toast.error(t('errors.permissionDenied'));

        return;
      }

      if (isEditMode && patientId) {
        const allergyIds = [...selectedAllergyIds];
        setIsOpen(false);
        setIsWorking(true);
        try {
          const result = await updatePatientWithAllergies({
            patientId,
            body: {
              fullName,
              phone: values.phone?.trim() || null,
              gender: values.gender ?? null,
              dateOfBirth
            },
            allergyIds
          });
          if (result.allergyError) {
            handleError(result.allergyError, { forceToast: true });
          }
          onSuccess?.();
        } catch (error) {
          handleError(error);
        } finally {
          setIsWorking(false);
        }
      } else {
        const allergyIdsToAssign = [...selectedAllergyIds];

        setIsOpen(false);
        setIsWorking(true);
        try {
          const created = await createPatient({
            fullName,
            ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
            ...(values.gender ? { gender: values.gender } : {}),
            ...(dateOfBirth ? { dateOfBirth } : {}),
            ...(allergyIdsToAssign.length > 0
              ? { optimisticAllergyIds: allergyIdsToAssign }
              : {})
          });
          if (allergyIdsToAssign.length > 0 && created.id) {
            try {
              await assignAllergies({
                patientId: created.id,
                body: { allergyIds: allergyIdsToAssign }
              });
            } catch (assignError) {
              handleError(assignError, { forceToast: true });
            }
          }
          onCreateSuccess?.(created);
        } catch (error) {
          toast.error(getErrorMessage(error));
        } finally {
          setIsWorking(false);
        }
      }
    },
    [
      clinicId,
      assignAllergies,
      createPatient,
      hasRequiredPermission,
      isEditMode,
      onCreateSuccess,
      onSuccess,
      patientId,
      permissions.isPermissionsReady,
      selectedAllergyIds,
      t,
      updatePatientWithAllergies
    ]
  );

  const onSubmit = handleFormSubmit(submitHandler);

  const isSubmitting = isWorking;

  const allergiesIsLoading = isOpen && !!clinicId && allergiesList.isPending;

  const allergies = useMemo(
    () => ({
      all: allAllergies,
      danger: dangerAllergies,
      normal: normalAllergies,
      selectedIds: selectedAllergyIds,
      setSelectedIds: setSelectedAllergyIds,
      isLoading: allergiesIsLoading
    }),
    [
      allAllergies,
      allergiesIsLoading,
      dangerAllergies,
      normalAllergies,
      selectedAllergyIds
    ]
  );

  return useMemo(
    () => ({
      isOpen,
      openDialog,
      closeDialog,
      form,
      onSubmit,
      isEditMode,
      isSubmitting,
      allergies,
      isLimitReached: false,
      patientLimit: { message: '' }
    }),
    [
      allergies,
      closeDialog,
      form,
      isEditMode,
      isOpen,
      isSubmitting,
      onSubmit,
      openDialog
    ]
  );
}
