import { useEffect, useMemo, useRef, useState } from 'react';

import { api } from '@/api';
import type { PatientSummaryListResponse } from '@/api/patients';
import {
  type CreateVisitDialogFormSchema,
  createVisitFormSchema
} from '@/schemas/pages/_app/patient-detail/create-visit-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { addMinutes, format } from 'date-fns';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { useSession } from '@/hooks/common/use-session';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import {
  type CreateVisitDialogOpenOptions,
  type CreateVisitDialogPatient,
  useDialogsStore
} from '@/stores/dialogs';
import { handleFormApiError } from '@/utils/common/handle-api-error';

const DEFAULT_DURATION_MINUTES = 15;

interface UseCreateVisitDialogOptions {
  defaultPatientId?: string;
  defaultPatient?: CreateVisitDialogPatient | null;
  isPatientContext?: boolean;
}

const buildDateTime = (dateValue: string, timeValue: string) => {
  const [year, month, day] = dateValue.split('-').map(Number);
  const [hour, minute] = timeValue.split(':').map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0);
};

type PatientOption = PatientSummaryListResponse['data'][number];

const getDefaultValues = (
  options?: CreateVisitDialogOpenOptions,
  defaultPatientId?: string,
  defaultDentistId?: string,
  defaultBranchId?: string
): CreateVisitDialogFormSchema => {
  if (options?.editData) {
    const editData = options.editData;
    const startDate = new Date(editData.startTime);
    const endDate = new Date(editData.endTime);
    const durationMinutes = Math.round(
      (endDate.getTime() - startDate.getTime()) / (1000 * 60)
    );
    return {
      patientId: editData.patientId,
      dentistId: editData.dentistId,
      branchId: defaultBranchId ?? '',
      title: '',
      notes: '',
      scheduledDateTime: startDate,
      duration: durationMinutes,
      date: format(startDate, 'yyyy-MM-dd'),
      startTime: format(startDate, 'HH:mm'),
      endTime: format(endDate, 'HH:mm')
    };
  }

  const baseDate = options?.date ? new Date(options.date) : new Date();
  const startDate = new Date(baseDate);

  if (options?.hour !== undefined && options?.minute !== undefined) {
    startDate.setHours(options.hour, options.minute, 0, 0);
  } else {
    const now = new Date();
    const roundedMinutes = now.getMinutes() < 30 ? 30 : 0;
    const roundedHours = now.getHours() + (now.getMinutes() < 30 ? 0 : 1);
    startDate.setHours(roundedHours, roundedMinutes, 0, 0);
  }

  const endDate = addMinutes(startDate, DEFAULT_DURATION_MINUTES);

  return {
    patientId: options?.patientId ?? defaultPatientId ?? '',
    dentistId: options?.dentistId ?? defaultDentistId ?? '',
    branchId: defaultBranchId ?? '',
    title: '',
    notes: '',
    scheduledDateTime: startDate,
    duration: DEFAULT_DURATION_MINUTES,
    date: format(baseDate, 'yyyy-MM-dd'),
    startTime: format(startDate, 'HH:mm'),
    endTime: format(endDate, 'HH:mm')
  };
};

export type CreateVisitDialogHook = ReturnType<typeof useCreateVisitDialog>;

export function useCreateVisitDialog(options: UseCreateVisitDialogOptions) {
  const { t } = useTranslation();
  const formSchema = useMemo(() => createVisitFormSchema(t), [t]);
  const sessionQuery = useSession();
  const visitLimit = useSubscriptionLimit('visits');
  const { hasPermission } = usePermissions();
  const canCreateVisit = hasPermission(PERMISSIONS.VISITS_CREATE);
  const canUpdateVisit = hasPermission(PERMISSIONS.VISITS_UPDATE);

  const isOpen = useDialogsStore((state) => state.isOpen('createVisit'));
  const openFn = useDialogsStore((state) => state.open);
  const closeFn = useDialogsStore((state) => state.close);
  const openOptions = useDialogsStore((state) => state.getData('createVisit'));
  const extras = useDialogsStore((state) => state.getExtras('createVisit'));
  const isEditMode = extras?.isEditMode ?? false;

  const openDialog = (payload?: CreateVisitDialogOpenOptions) =>
    openFn('createVisit', payload);
  const editData = openOptions?.editData ?? null;
  const defaultPatientId = options.defaultPatientId ?? options.defaultPatient?.id;

  const currentUserId = sessionQuery.data?.user?.id;
  const [isDateTimePickerOpen, setIsDateTimePickerOpen] = useState(false);
  const dateTimePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const dentistsSummaryQuery = api.dentists.hooks.useGetDentistsSummary(
    { page: 1, limit: 100 },
    { enabled: isOpen }
  );
  const branchesQuery = api.branches.hooks.useGetBranches(
    { limit: 100, isActive: true },
    { enabled: isOpen }
  );

  const branchOptions = useMemo(
    () => branchesQuery.data?.data ?? [],
    [branchesQuery.data?.data]
  );
  const dentistOptions = useMemo(
    () => dentistsSummaryQuery.data?.data ?? [],
    [dentistsSummaryQuery.data?.data]
  );

  const currentUserDentist = useMemo(() => {
    if (!currentUserId) return null;
    return dentistOptions.find((d) => d.userId === currentUserId) ?? null;
  }, [currentUserId, dentistOptions]);

  const defaultBranchId = useMemo(() => {
    if (!branchOptions.length) return undefined;
    const mainBranch = branchOptions.find((branch) => branch.isMain);
    return mainBranch?.id ?? branchOptions[0]?.id;
  }, [branchOptions]);

  const form = useForm<CreateVisitDialogFormSchema>({
    defaultValues: getDefaultValues(
      undefined,
      defaultPatientId,
      currentUserDentist?.id,
      defaultBranchId
    ),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (!isOpen) return;
    form.reset(
      getDefaultValues(
        openOptions ?? undefined,
        defaultPatientId,
        currentUserDentist?.id,
        defaultBranchId
      )
    );
  }, [form, isOpen, openOptions, defaultPatientId, currentUserDentist?.id, defaultBranchId]);

  const selectedPatientId = useWatch({
    control: form.control,
    name: 'patientId'
  });

  const openPatient = useMemo(() => {
    if (openOptions?.patient && openOptions.patient.id === selectedPatientId) {
      return openOptions.patient;
    }
    if (
      options.defaultPatient &&
      options.defaultPatient.id === selectedPatientId
    ) {
      return options.defaultPatient;
    }
    return null;
  }, [openOptions?.patient, options.defaultPatient, selectedPatientId]);

  const shouldFetchSelectedPatient = isOpen && !!selectedPatientId;
  const patientsSummaryQuery = api.patients.hooks.useGetPatientsSummary(
    { page: 1, limit: 100 },
    { enabled: isOpen }
  );
  const selectedPatientQuery = api.patients.hooks.useGetPatient(
    selectedPatientId ?? '',
    { enabled: shouldFetchSelectedPatient }
  );
  const selectedPatient = useMemo(
    () => selectedPatientQuery.data ?? openPatient ?? null,
    [selectedPatientQuery.data, openPatient]
  );

  const patientOptions = useMemo<PatientOption[]>(() => {
    const summary = patientsSummaryQuery.data?.data ?? [];
    const seeded: PatientOption[] = [];

    const addPatient = (patient?: CreateVisitDialogPatient | null) => {
      if (!patient) return;
      if (seeded.some((item) => item.id === patient.id)) return;
      seeded.push({
        id: patient.id,
        firstName: patient.firstName,
        lastName: patient.lastName,
        customId: patient.customId ?? null,
        photoUrl: patient.photoUrl ?? null
      });
    };

    addPatient(openOptions?.patient ?? null);
    addPatient(options.defaultPatient ?? null);
    addPatient(
      selectedPatientQuery.data
        ? {
            id: selectedPatientQuery.data.id,
            firstName: selectedPatientQuery.data.firstName,
            lastName: selectedPatientQuery.data.lastName,
            customId: selectedPatientQuery.data.customId ?? null,
            photoUrl: selectedPatientQuery.data.photoUrl ?? null
          }
        : null
    );

    const combined = [...seeded];
    summary.forEach((patient) => {
      if (!combined.some((item) => item.id === patient.id)) {
        combined.push(patient);
      }
    });

    if (
      selectedPatientId &&
      !combined.some((item) => item.id === selectedPatientId)
    ) {
      combined.unshift({
        id: selectedPatientId,
        firstName: t(
          'patientDetail.createVisitDialog.loadingPatient',
          'Loading patient...'
        ),
        lastName: '',
        customId: null,
        photoUrl: null
      });
    }

    return combined;
  }, [
    openOptions?.patient,
    options.defaultPatient,
    patientsSummaryQuery.data,
    selectedPatientId,
    selectedPatientQuery.data,
    t
  ]);

  const createVisitMutation = api.visits.hooks.useCreateVisit({
    onSuccess: () => {
      closeFn('createVisit');
      setTimeout(() => {
        form.reset(
          getDefaultValues(
            undefined,
            defaultPatientId,
            currentUserDentist?.id,
            defaultBranchId
          )
        );
      }, 300);
    }
  });

  const updateVisitMutation = api.visits.hooks.useUpdateVisit({
    onSuccess: () => {
      closeFn('createVisit');
      setTimeout(() => {
        form.reset(
          getDefaultValues(
            undefined,
            defaultPatientId,
            currentUserDentist?.id,
            defaultBranchId
          )
        );
      }, 300);
    }
  });

  const closeDialog = () => {
    closeFn('createVisit');
    setTimeout(() => {
      form.reset(
        getDefaultValues(
          undefined,
          defaultPatientId,
          currentUserDentist?.id,
          defaultBranchId
        )
      );
    }, 300);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (!selectedPatient) {
      toast.error(
        t(
          'patientDetail.createVisitDialog.validation.patientRequired',
          'Patient is required'
        )
      );
      return;
    }

    try {
      const startDate = buildDateTime(values.date, values.startTime);
      const endDate = buildDateTime(values.date, values.endTime);

      if (isEditMode && editData) {
        await updateVisitMutation.mutateAsync({
          visitId: editData.id,
          body: {
            dentistId: values.dentistId,
            title: values.title || null,
            notes: values.notes || null,
            scheduledAt: startDate.toISOString(),
            endTime: endDate.toISOString()
          },
          patientId: values.patientId
        });
      } else {
        await createVisitMutation.mutateAsync({
          patientId: values.patientId,
          dentistId: values.dentistId,
          branchId: values.branchId,
          title: values.title || null,
          notes: values.notes || null,
          scheduledAt: startDate.toISOString(),
          endTime: endDate.toISOString()
        });
      }
    } catch (error) {
      handleFormApiError(error, form);
    }
  });

  const isLimitReached = !isEditMode && !visitLimit.allowed;
  const canModifyVisit = isEditMode ? canUpdateVisit : canCreateVisit;

  return {
    isOpen,
    isEditMode,
    editData,
    isPatientContext: options.isPatientContext ?? false,
    openDialog: canCreateVisit ? openDialog : undefined,
    closeDialog,
    form,
    onSubmit: canModifyVisit ? onSubmit : undefined,
    patients: patientOptions,
    dentists: dentistOptions,
    branches: branchOptions,
    isPatientsLoading: patientsSummaryQuery.isFetching,
    isDentistsLoading: dentistsSummaryQuery.isFetching,
    isBranchesLoading: branchesQuery.isFetching,
    isPatientLoading:
      shouldFetchSelectedPatient &&
      selectedPatientQuery.isFetching &&
      !openPatient,
    hasPatientSelected: !!selectedPatientId,
    isSubmitting: createVisitMutation.isPending || updateVisitMutation.isPending,
    isDateTimePickerOpen,
    setIsDateTimePickerOpen,
    dateTimePickerTriggerRef,
    visitLimit,
    isLimitReached,
    canCreateVisit,
    canModifyVisit
  };
}
