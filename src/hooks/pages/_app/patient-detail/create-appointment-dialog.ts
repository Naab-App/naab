import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { branches as branchesApi } from '@/api/branches';
import { dentists as dentistsApi } from '@/api/dentists';
import { patients as patientsApi, patientsKeys } from '@/api/patients';
import type {
  PatientAppointmentsResponse,
  PatientSummaryListResponse
} from '@/api/patients/types';
import { treatmentPlans as treatmentPlansApi } from '@/api/treatment-plans';
import {
  type CreateAppointmentDialogFormSchema,
  createAppointmentFormSchema
} from '@/schemas/pages/_app/patient-detail/create-appointment-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { addMinutes, format } from 'date-fns';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { PERMISSIONS } from '@/constants/core/route-permissions';
import { usePermissions } from '@/hooks/common';
import { useSession } from '@/hooks/common/use-session';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import {
  type CreateAppointmentDialogOpenOptions,
  type CreateAppointmentDialogPatient,
  useDialogsStore
} from '@/stores/dialogs';
import { handleFormApiError } from '@/utils/common/handle-api-error';

const DEFAULT_DURATION_MINUTES = 30;

type OpenDialogOptions = CreateAppointmentDialogOpenOptions;

interface UseCreateAppointmentDialogOptions {
  defaultPatientId?: string;
  defaultPatient?: CreateAppointmentDialogPatient | null;
}

interface OptimisticAppointmentContext {
  previousQueries: Array<
    [readonly unknown[], PatientAppointmentsResponse | undefined]
  >;
  tempId: string;
}

const buildDateTime = (dateValue: string, timeValue: string) => {
  const [year, month, day] = dateValue.split('-').map(Number);
  const [hour, minute] = timeValue.split(':').map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0);
};

type PatientOption = PatientSummaryListResponse['data'][number];

const getDefaultValues = (
  options?: OpenDialogOptions,
  defaultPatientId?: string,
  defaultDentistId?: string,
  defaultBranchId?: string
): CreateAppointmentDialogFormSchema => {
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
      branchId: '',
      treatmentPlanId: editData.treatmentPlanId ?? null,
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
    treatmentPlanId: options?.treatmentPlanId ?? null,
    title: '',
    notes: '',
    scheduledDateTime: startDate,
    duration: DEFAULT_DURATION_MINUTES,
    date: format(baseDate, 'yyyy-MM-dd'),
    startTime: format(startDate, 'HH:mm'),
    endTime: format(endDate, 'HH:mm')
  };
};

export type CreateAppointmentDialogHook = ReturnType<
  typeof useCreateAppointmentDialog
>;

export function useCreateAppointmentDialog(
  options: UseCreateAppointmentDialogOptions
) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const formSchema = useMemo(() => createAppointmentFormSchema(t), [t]);
  const queryClient = useQueryClient();
  const sessionQuery = useSession();
  const appointmentLimit = useSubscriptionLimit('appointments');
  const { hasPermission } = usePermissions();
  const canCreateAppointment = hasPermission(PERMISSIONS.APPOINTMENTS_CREATE);
  const canUpdateAppointment = hasPermission(PERMISSIONS.APPOINTMENTS_UPDATE);
  const isOpen = useDialogsStore((state) => state.isOpen('createAppointment'));
  const openFn = useDialogsStore((state) => state.open);
  const closeFn = useDialogsStore((state) => state.close);
  const openOptions = useDialogsStore((state) =>
    state.getData('createAppointment')
  );
  const extras = useDialogsStore((state) =>
    state.getExtras('createAppointment')
  );
  const isEditMode = extras?.isEditMode ?? false;
  const openDialog = (options?: CreateAppointmentDialogOpenOptions) =>
    openFn('createAppointment', options);
  const closeDialogState = useCallback(
    () => closeFn('createAppointment'),
    [closeFn]
  );
  const editData = openOptions?.editData ?? null;
  const defaultPatientId =
    options.defaultPatientId ?? options.defaultPatient?.id;

  const currentUserId = sessionQuery.data?.user?.id;

  const [isDateTimePickerOpen, setIsDateTimePickerOpen] = useState(false);
  const dateTimePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const dentistsSummaryQuery = dentistsApi.useGetDentistsSummary(
    { page: 1, limit: 100 },
    { enabled: isOpen }
  );

  const branchesQuery = branchesApi.useGetBranches(
    { limit: 100, isActive: true },
    { enabled: isOpen }
  );

  const createDentistMutation = dentistsApi.useCreateDentist();

  const branchOptions = useMemo(() => {
    return branchesQuery.data?.data ?? [];
  }, [branchesQuery.data?.data]);

  const dentistOptions = useMemo(() => {
    const existingDentists = dentistsSummaryQuery.data?.data ?? [];

    const options: Array<{
      id: string;
      userId: string;
      name: string;
      image?: string | null;
      hasDentistProfile: boolean;
    }> = existingDentists.map((dentist) => ({
      id: dentist.id,
      userId: dentist.userId,
      name: dentist.user.name,
      image: dentist.user.image,
      hasDentistProfile: true
    }));

    return options;
  }, [dentistsSummaryQuery.data?.data]);

  const currentUserDentist = useMemo(() => {
    if (!currentUserId) return null;
    return dentistOptions.find((d) => d.userId === currentUserId) ?? null;
  }, [currentUserId, dentistOptions]);

  const defaultBranchId = useMemo(() => {
    const branches = branchOptions;
    if (branches.length === 0) return undefined;

    const mainBranch = branches.find((b) => b.isMain);
    return mainBranch?.id ?? branches[0]?.id;
  }, [branchOptions]);

  const form = useForm<CreateAppointmentDialogFormSchema>({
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
  }, [
    form,
    isOpen,
    openOptions,
    defaultPatientId,
    currentUserDentist?.id,
    defaultBranchId
  ]);

  const selectedPatientId = useWatch({
    control: form.control,
    name: 'patientId'
  });

  const treatmentPlansQuery = treatmentPlansApi.useGetTreatmentPlans(
    { patientId: selectedPatientId ?? undefined, limit: 100 },
    { enabled: isOpen && !!selectedPatientId }
  );

  const treatmentPlanOptions = useMemo(() => {
    const plans = treatmentPlansQuery.data?.data ?? [];
    return plans.filter(
      (plan) => plan.status === 'pending' || plan.status === 'in_progress'
    );
  }, [treatmentPlansQuery.data?.data]);

  const previousPatientIdRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (
      previousPatientIdRef.current &&
      previousPatientIdRef.current !== selectedPatientId
    ) {
      form.setValue('treatmentPlanId', null);
    }
    previousPatientIdRef.current = selectedPatientId;
  }, [selectedPatientId, form]);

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

  const patientsSummaryQuery = patientsApi.useGetPatientsSummary(
    { page: 1, limit: 100 },
    { enabled: isOpen }
  );

  const selectedPatientQuery = patientsApi.useGetPatient(
    selectedPatientId ?? '',
    { enabled: shouldFetchSelectedPatient }
  );

  const selectedPatient = useMemo(() => {
    return selectedPatientQuery.data ?? openPatient ?? null;
  }, [openPatient, selectedPatientQuery.data]);

  const patientOptions = useMemo<PatientOption[]>(() => {
    const summary = patientsSummaryQuery.data?.data ?? [];
    const seeded: PatientOption[] = [];

    const addPatient = (patient?: CreateAppointmentDialogPatient | null) => {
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
        firstName: t('patientDetail.createAppointmentDialog.loadingPatient'),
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

  const createAppointmentMutation = patientsApi.useCreatePatientAppointment({
    onMutate: async (variables) => {
      const tempId = `temp-${Date.now()}`;
      const nowIso = new Date().toISOString();
      const optimisticAppointment: PatientAppointmentsResponse['data'][number] =
        {
          id: tempId,
          patientId: variables.patientId,
          dentistId: variables.dentistId,
          organizationId: selectedPatient?.organizationId ?? '',
          startTime: variables.startTime ?? nowIso,
          endTime: variables.endTime ?? nowIso,
          status: variables.status ?? 'scheduled',
          notes: variables.notes ?? null,
          createdAt: nowIso,
          updatedAt: nowIso
        };

      const baseKey = patientsKeys.appointmentLists();
      await queryClient.cancelQueries({ queryKey: baseKey });

      const previousQueries =
        queryClient.getQueriesData<PatientAppointmentsResponse>({
          queryKey: baseKey
        });

      previousQueries.forEach(([queryKey, data]) => {
        const patientId = queryKey[baseKey.length];
        if (patientId !== variables.patientId || !data) return;
        queryClient.setQueryData<PatientAppointmentsResponse>(queryKey, {
          ...data,
          data: [optimisticAppointment, ...data.data],
          meta: data.meta
            ? { ...data.meta, total: data.meta.total + 1 }
            : data.meta
        });
      });

      return { previousQueries, tempId } satisfies OptimisticAppointmentContext;
    },
    onError: (_error, _variables, context) => {
      if (!context?.previousQueries) return;
      context.previousQueries.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data);
      });
    },
    onSuccess: (data, _variables, context) => {
      if (context?.tempId) {
        const baseKey = patientsKeys.appointmentLists();
        queryClient.setQueriesData<PatientAppointmentsResponse>(
          { queryKey: baseKey },
          (old) => {
            if (!old) return old;
            const nextData = old.data.map((item) =>
              item.id === context.tempId ? data : item
            );
            return nextData === old.data ? old : { ...old, data: nextData };
          }
        );
      }

      closeDialogState();
      setTimeout(
        () =>
          form.reset(
            getDefaultValues(
              undefined,
              defaultPatientId,
              currentUserDentist?.id,
              defaultBranchId
            )
          ),
        300
      );
    }
  });

  const updateAppointmentMutation = patientsApi.useUpdatePatientAppointment({
    onSuccess: () => {
      closeDialogState();
      setTimeout(
        () =>
          form.reset(
            getDefaultValues(
              undefined,
              defaultPatientId,
              currentUserDentist?.id,
              defaultBranchId
            )
          ),
        300
      );
    }
  });

  const closeDialog = () => {
    closeDialogState();
    setTimeout(
      () =>
        form.reset(
          getDefaultValues(
            undefined,
            defaultPatientId,
            currentUserDentist?.id,
            defaultBranchId
          )
        ),
      300
    );
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (!selectedPatient) {
      toast.error(
        t('patientDetail.createAppointmentDialog.validation.patientRequired')
      );
      return;
    }

    try {
      const startDate = buildDateTime(values.date, values.startTime);
      const endDate = buildDateTime(values.date, values.endTime);

      const selectedDentistOption = dentistOptions.find(
        (d) => d.id === values.dentistId
      );

      let dentistId = values.dentistId;

      if (selectedDentistOption && !selectedDentistOption.hasDentistProfile) {
        const newDentist = await createDentistMutation.mutateAsync({
          userId: selectedDentistOption.userId
        });
        dentistId = newDentist.id;
      }

      if (isEditMode && editData) {
        await updateAppointmentMutation.mutateAsync({
          appointmentId: editData.id,
          body: {
            dentistId,
            branchId: values.branchId,
            treatmentPlanId: values.treatmentPlanId || null,
            title: values.title || null,
            startTime: startDate.toISOString(),
            endTime: endDate.toISOString()
          }
        });
      } else {
        await createAppointmentMutation.mutateAsync({
          patientId: values.patientId,
          dentistId,
          branchId: values.branchId,
          treatmentPlanId: values.treatmentPlanId || null,
          title: values.title || null,
          startTime: startDate.toISOString(),
          endTime: endDate.toISOString(),
          status: 'scheduled'
        });
      }
    } catch (error) {
      handleFormApiError(error, form);
    }
  });

  const isLimitReached = !isEditMode && !appointmentLimit.allowed;

  const hasNoTreatmentPlans =
    !!selectedPatientId &&
    !treatmentPlansQuery.isFetching &&
    treatmentPlanOptions.length === 0;

  const handleContinueToTreatmentPlan = useCallback(() => {
    const patientId = form.getValues('patientId');
    const treatmentPlanId = form.getValues('treatmentPlanId');
    const scheduledDateTime = form.getValues('scheduledDateTime');
    const durationMinutes = form.getValues('duration');
    if (!patientId) return;
    closeDialogState();

    const visitDateTime = scheduledDateTime?.toISOString();
    const visitDuration =
      durationMinutes >= 60
        ? `${Math.floor(durationMinutes / 60)}h`
        : `${durationMinutes}m`;

    if (!treatmentPlanId) {
      navigate({
        to: '/treatment-plan/$patientId/$treatmentPlanId',
        params: { patientId, treatmentPlanId: 'new' },
        search: { addVisit: true, visitDateTime, visitDuration }
      });
      return;
    }

    navigate({
      to: '/treatment-plan/$patientId/$treatmentPlanId',
      params: { patientId, treatmentPlanId },
      search: { addVisit: true, visitDateTime, visitDuration }
    });
  }, [form, closeDialogState, navigate]);

  const canModifyAppointment = isEditMode
    ? canUpdateAppointment
    : canCreateAppointment;

  return {
    isOpen,
    isEditMode,
    editData,
    openDialog: canCreateAppointment ? openDialog : undefined,
    closeDialog,
    form,
    onSubmit: canModifyAppointment ? onSubmit : undefined,
    patients: patientOptions,
    dentists: dentistOptions,
    branches: branchOptions,
    treatmentPlans: treatmentPlanOptions,
    isPatientsLoading: patientsSummaryQuery.isFetching,
    isDentistsLoading: dentistsSummaryQuery.isFetching,
    isBranchesLoading: branchesQuery.isFetching,
    isTreatmentPlansLoading: treatmentPlansQuery.isFetching,
    isPatientLoading:
      shouldFetchSelectedPatient &&
      selectedPatientQuery.isFetching &&
      !openPatient,
    hasPatientSelected: !!selectedPatientId,
    isSubmitting:
      createAppointmentMutation.isPending ||
      createDentistMutation.isPending ||
      updateAppointmentMutation.isPending,
    isDateTimePickerOpen,
    setIsDateTimePickerOpen,
    dateTimePickerTriggerRef,
    appointmentLimit,
    isLimitReached,
    hasNoTreatmentPlans,
    handleContinueToTreatmentPlan,
    canCreateAppointment,
    canModifyAppointment
  };
}
