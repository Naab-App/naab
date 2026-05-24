import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { hooks as allergiesHooks } from '@/lib/convex/data/allergies';
import type { AllergyResponse } from '@/lib/convex/data/allergies/types';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import type { CreatePatientResponse } from '@/lib/convex/data/patients/types';
import { handleError } from '@/lib/errors';
import {
  type PatientFormSchema,
  createPatientFormSchema
} from '@/schemas/pages/_app/patients/patient-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import type { PatientGender } from '@naab/shared/clinical';
import { expandIsraelPalestinePhoneForNationalInput } from '@naab/shared/phone';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';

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

interface PatientSeedData {
  fullName?: string;
  phone?: string | null;
  gender?: PatientGender | null;
  dateOfBirth?: string | null;
}

const EMPTY_FORM_VALUES: PatientFormSchema = {
  name: '',
  phone: '',
  gender: null,
  dateOfBirth: null
};

function getEmptyFormValues(): PatientFormSchema {
  return { ...EMPTY_FORM_VALUES };
}

function normalizePatientGender(
  gender: PatientGender | null | undefined
): PatientFormSchema['gender'] {
  if (gender === 'male' || gender === 'female') {
    return gender;
  }

  return null;
}

function buildEditFormValues(
  seed: PatientSeedData,
  fallback: PatientDialogPatientData
): PatientFormSchema {
  const name = seed.fullName ?? fallback.patientName;
  const phoneRaw = seed.phone ?? fallback.patientPhone;
  const gender = seed.gender ?? fallback.patientGender;
  const dateOfBirth = seed.dateOfBirth ?? fallback.patientDateOfBirth ?? null;

  return {
    name,
    phone: phoneRaw
      ? expandIsraelPalestinePhoneForNationalInput(phoneRaw)
      : '',
    gender: normalizePatientGender(gender),
    dateOfBirth
  };
}

function partitionAllergiesByDanger(allergies: AllergyResponse[]) {
  const danger: AllergyResponse[] = [];
  const normal: AllergyResponse[] = [];

  for (const allergy of allergies) {
    if (allergy.dangerLevel === 'danger') {
      danger.push(allergy);
      continue;
    }

    normal.push(allergy);
  }

  return { danger, normal };
}

function areAllergyIdsEqual(left: string[], right: string[]): boolean {
  return (
    left.length === right.length &&
    left.every((id, index) => id === right[index])
  );
}

function toastPermissionDenied(
  t: ReturnType<typeof useTranslation>['t'],
  isEditMode: boolean
) {
  toast.error(
    t(
      isEditMode
        ? 'patients.patientDialog.editPermissionLostToast'
        : 'patients.patientDialog.createPermissionLostToast'
    )
  );
}

export function usePatientDialog(options?: PatientDialogOptions) {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const patient = options?.patient ?? null;
  const onSuccess = options?.onSuccess;
  const onCreateSuccess = options?.onCreateSuccess;
  const patientId = patient?.patientId ?? null;
  const isEditMode = patientId !== null;
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAllergyIds, setSelectedAllergyIds] = useState<string[]>([]);
  const permissionCloseToastShownRef = useRef(false);

  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const clinicId = activeClinic?.id;

  const fullPatientQuery = patientsHooks.useGetPatient(patientId ?? '', {
    enabled: isOpen && patientId !== null
  });
  const fullPatient = fullPatientQuery.data;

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
      enabled: isOpen && isEditMode && patientId !== null && !!clinicId
    }
  );

  const currentAllergyIds = useMemo(
    () =>
      patientAllergiesList.data?.data.map((allergy) => allergy.allergyId) ??
      patient?.currentAllergyIds ??
      [],
    [patient?.currentAllergyIds, patientAllergiesList.data?.data]
  );

  const createPatientMutation = patientsHooks.useCreatePatient();
  const updatePatientWithAllergiesMutation =
    patientsHooks.useUpdatePatientWithAllergies();
  const assignAllergiesMutation = allergiesHooks.useSetPatientAllergies();

  const formSchema = useMemo(
    () =>
      createPatientFormSchema(t, {
        originalPhone: fullPatient?.phone ?? patient?.patientPhone ?? null
      }),
    [fullPatient?.phone, patient?.patientPhone, t]
  );

  const defaultFormValues = useMemo(() => {
    if (!patientId || !patient) {
      return getEmptyFormValues();
    }

    return buildEditFormValues(
      {
        fullName: fullPatient?.fullName,
        phone: fullPatient?.phone,
        gender: fullPatient?.gender,
        dateOfBirth: fullPatient?.dateOfBirth
      },
      patient
    );
  }, [fullPatient, patient, patientId]);

  const form = useAppForm<PatientFormSchema>({
    defaultValues: defaultFormValues,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const closeDialog = useCallback(() => {
    setIsOpen(false);
    setSelectedAllergyIds([]);
  }, []);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        setIsOpen(true);

        return;
      }

      closeDialog();
    },
    [closeDialog]
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    form.reset(defaultFormValues);
    if (!isEditMode) {
      setSelectedAllergyIds([]);

      return;
    }

    setSelectedAllergyIds((previous) =>
      areAllergyIdsEqual(previous, currentAllergyIds)
        ? previous
        : [...currentAllergyIds]
    );
  }, [currentAllergyIds, defaultFormValues, form, isEditMode, isOpen]);

  const openDialog = useCallback(() => {
    if (permissions.isPermissionsReady && !hasRequiredPermission) {
      toastPermissionDenied(t, isEditMode);

      return;
    }

    setIsOpen(true);
  }, [hasRequiredPermission, isEditMode, permissions.isPermissionsReady, t]);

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
      toastPermissionDenied(t, isEditMode);
    }
  }, [
    closeDialog,
    hasRequiredPermission,
    isEditMode,
    isOpen,
    permissions.isPermissionsReady,
    t
  ]);

  const onSubmit = form.handleSubmit((values) => {
    if (!clinicId) {
      handleError(new Error('No active clinic'), { forceToast: true });

      return;
    }

    const fullName = values.name;
    const dateOfBirth = values.dateOfBirth ?? null;
    const allergyIds = [...selectedAllergyIds];

    closeDialog();

    if (isEditMode && patientId) {
      updatePatientWithAllergiesMutation.mutate(
        {
          patientId,
          body: {
            fullName,
            phone: values.phone?.trim() || null,
            gender: values.gender ?? null,
            dateOfBirth
          },
          allergyIds
        },
        {
          onSuccess: (result) => {
            if (result.allergyError) {
              handleError(result.allergyError, { forceToast: true });
            }
            onSuccess?.();
          },
          onError: (error) => handleError(error)
        }
      );

      return;
    }

    createPatientMutation.mutate(
      {
        fullName,
        ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
        ...(values.gender ? { gender: values.gender } : {}),
        ...(dateOfBirth ? { dateOfBirth } : {}),
        ...(allergyIds.length > 0 ? { optimisticAllergyIds: allergyIds } : {})
      },
      {
        onSuccess: (created) => {
          if (allergyIds.length > 0 && created.id) {
            assignAllergiesMutation.mutate(
              {
                patientId: created.id,
                body: { allergyIds }
              },
              {
                onError: (assignError) =>
                  handleError(assignError, { forceToast: true })
              }
            );
          }
          onCreateSuccess?.(created);
        },
        onError: (error) => handleError(error)
      }
    );
  });

  const allAllergies = allergiesList.data?.data ?? [];
  const { danger: dangerAllergies, normal: normalAllergies } =
    partitionAllergiesByDanger(allAllergies);

  const isSubmitting =
    createPatientMutation.isPending ||
    updatePatientWithAllergiesMutation.isPending ||
    assignAllergiesMutation.isPending;

  return {
    isOpen,
    openDialog,
    closeDialog,
    handleOpenChange,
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
      isLoading: isOpen && !!clinicId && allergiesList.isPending
    }
  };
}
