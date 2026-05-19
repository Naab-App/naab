import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from '@/lib/convex/data/auth';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import { handleError } from '@/lib/errors';
import {
  type CreateVisitDialogFormSchema,
  createVisitFormSchema
} from '@/schemas/pages/_app/patient-detail/create-visit-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useDebouncer } from '@tanstack/react-pacer';
import { addMinutes, differenceInMinutes, format } from 'date-fns';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import {
  CREATE_VISIT_DIALOG_BRANCH_LIMIT,
  CREATE_VISIT_DIALOG_DENTIST_SUMMARY_LIMIT
} from '@/constants/core/create-visit-dialog';
import { useDefaultBranchId } from '@/hooks/common/default-branch';
import { usePatientSummaryList } from '@/hooks/common/patient-summary-list';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import type {
  CreateVisitDialogOpenOptions,
  CreateVisitDialogPatient
} from '@/stores/dialogs/store';
import { useDialogsStore } from '@/stores/dialogs/store';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';

const DEFAULT_DURATION_MINUTES = 15;

interface CreateVisitDialogPropsHook {
  defaultPatientId?: string;
  defaultPatient?: CreateVisitDialogPatient | null;
  isPatientContext?: boolean;
}

interface CreateVisitDialogPatientListItem {
  id: string;
  fullName?: string;
}

const buildDateTime = (dateValue: string, timeValue: string) => {
  const [year, month, day] = dateValue.split('-').map(Number);
  const [hour, minute] = timeValue.split(':').map(Number);

  return new Date(year, month - 1, day, hour, minute, 0, 0);
};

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
  const rangeEndDate = options?.endDate ? new Date(options.endDate) : null;
  const resolvedEndDate =
    rangeEndDate && rangeEndDate.getTime() > startDate.getTime()
      ? rangeEndDate
      : endDate;
  const durationMinutes = Math.max(
    DEFAULT_DURATION_MINUTES,
    differenceInMinutes(resolvedEndDate, startDate)
  );

  return {
    patientId: options?.patientId ?? defaultPatientId ?? '',
    dentistId: options?.dentistId ?? defaultDentistId ?? '',
    branchId: defaultBranchId ?? '',
    title: '',
    notes: '',
    scheduledDateTime: startDate,
    duration: durationMinutes,
    date: format(baseDate, 'yyyy-MM-dd'),
    startTime: format(startDate, 'HH:mm'),
    endTime: format(resolvedEndDate, 'HH:mm')
  };
};

export type CreateVisitDialogHook = ReturnType<typeof useCreateVisitDialog>;

export function useCreateVisitDialog(props: CreateVisitDialogPropsHook) {
  const { t } = useTranslation();
  const formSchema = useMemo(() => createVisitFormSchema(t), [t]);
  const sessionQuery = useSession();
  const isOpen = useDialogsStore((state) => state.isOpen('createVisit'));
  const openFn = useDialogsStore((state) => state.open);
  const closeFn = useDialogsStore((state) => state.close);
  const openOptions = useDialogsStore((state) => state.getData('createVisit'));
  const extras = useDialogsStore((state) => state.getExtras('createVisit'));
  const clearPendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.clearSelection
  );
  const isEditMode = extras?.isEditMode ?? false;

  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const permissionCloseToastShownRef = useRef(false);

  const openDialog = (payload?: CreateVisitDialogOpenOptions) =>
    openFn('createVisit', payload);
  const editData = openOptions?.editData ?? null;
  const defaultPatientId = props.defaultPatientId ?? props.defaultPatient?.id;

  const currentUserId = sessionQuery.data?.user?.id;
  const [isDateTimePickerOpen, setIsDateTimePickerOpen] = useState(false);
  const dateTimePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const dentistsSummaryQuery = dentistsHooks.useGetDentistsSummary(
    { page: 1, limit: CREATE_VISIT_DIALOG_DENTIST_SUMMARY_LIMIT },
    { enabled: isOpen }
  );
  const branchesQuery = branchesHooks.useGetBranches(
    { limit: CREATE_VISIT_DIALOG_BRANCH_LIMIT, isActive: true },
    { enabled: isOpen }
  );

  const branchOptions = useMemo(
    () => branchesQuery.data?.data ?? [],
    [branchesQuery.data?.data]
  );
  const dentistOptions = useMemo(
    () =>
      (dentistsSummaryQuery.data?.data ?? []).filter(
        (dentist) => dentist.isArchived !== true
      ),
    [dentistsSummaryQuery.data?.data]
  );

  const currentUserDentist = useMemo(() => {
    if (!currentUserId) return null;

    return dentistOptions.find((d) => d.userId === currentUserId) ?? null;
  }, [currentUserId, dentistOptions]);

  const defaultBranchId = useDefaultBranchId(branchOptions);

  const form = useForm<CreateVisitDialogFormSchema>({
    defaultValues: getDefaultValues(
      undefined,
      defaultPatientId,
      currentUserDentist?.id,
      defaultBranchId
    ),
    resolver: zodResolver(formSchema) as never,
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const dentistIdWatch = useWatch({
    control: form.control,
    name: 'dentistId'
  });
  const isFormDirty = form.formState.isDirty;
  const permissionDentistId = useMemo(() => {
    if (isEditMode && editData) {
      return editData.dentistId;
    }
    if (isFormDirty) {
      return dentistIdWatch || null;
    }

    return (
      dentistIdWatch || openOptions?.dentistId || currentUserDentist?.id || null
    );
  }, [
    currentUserDentist?.id,
    dentistIdWatch,
    editData,
    isEditMode,
    isFormDirty,
    openOptions?.dentistId
  ]);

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

  const hasRequiredPermission = useMemo(() => {
    if (!permissions.isPermissionsReady) {
      return true;
    }
    if (!visitsTreatmentPlansPermissions.canView) {
      return false;
    }

    if (isEditMode && editData) {
      return visitsTreatmentPlansPermissions.canMutateVisitForDentist(
        editData.dentistId
      );
    }
    if (!permissionDentistId) {
      return true;
    }

    return visitsTreatmentPlansPermissions.canCreateEditForDentist(
      permissionDentistId
    );
  }, [
    visitsTreatmentPlansPermissions,
    permissionDentistId,
    editData,
    isEditMode,
    permissions.isPermissionsReady
  ]);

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

    clearPendingVisitCreateSelection();
    closeFn('createVisit');
    if (!permissionCloseToastShownRef.current) {
      permissionCloseToastShownRef.current = true;
      toast.error(t('patientDetail.createVisitDialog.permissionLostToast'));
    }
  }, [
    clearPendingVisitCreateSelection,
    closeFn,
    hasRequiredPermission,
    isOpen,
    permissions.isPermissionsReady,
    t
  ]);

  const seedPatient = useMemo(() => {
    const patient = openOptions?.patient ?? props.defaultPatient ?? null;
    if (!patient) return null;

    return {
      id: patient.id,
      fullName: patient.fullName,
      photoUrl: patient.photoUrl ?? null,
      customId: patient.customId ?? null
    };
  }, [openOptions?.patient, props.defaultPatient]);

  const [patientSearchInput, setPatientSearchInput] = useState('');
  const [debouncedPatientSearch, setDebouncedPatientSearch] = useState('');

  const patientSearchDebouncer = useDebouncer(
    (value: string) => {
      setDebouncedPatientSearch(value);
    },
    { wait: SEARCH_INPUT_DEBOUNCE_MS },
    () => null
  );

  const patientsQuery = usePatientSummaryList(
    debouncedPatientSearch || undefined,
    !!(isOpen && !props.isPatientContext)
  );
  const patientCountQuery = usePatientSummaryList(
    undefined,
    !!(isOpen && !props.isPatientContext)
  );

  const patientItems = patientsQuery.patients;

  const setPatientSearchQuery = useCallback(
    (value: string) => {
      setPatientSearchInput(value);
      patientSearchDebouncer.maybeExecute(value);
    },
    [patientSearchDebouncer]
  );

  useEffect(() => {
    if (!isOpen) {
      setPatientSearchInput('');
      setDebouncedPatientSearch('');
      patientSearchDebouncer.cancel();
    }
  }, [isOpen, patientSearchDebouncer]);

  const isPatientSearching = patientSearchInput !== debouncedPatientSearch;

  const createVisitMutation = visitsHooks.useCreateVisit({
    onError: (error) => {
      clearPendingVisitCreateSelection();
      handleError(error);
    }
  });
  const updateVisitMutation = visitsHooks.useUpdateVisit({
    onError: (error) => {
      handleError(error);
    }
  });

  const closeDialog = () => {
    clearPendingVisitCreateSelection();
    closeFn('createVisit');
  };

  const runAfterDialogCloses = useCallback(
    (mutation: () => void) => {
      clearPendingVisitCreateSelection();
      closeFn('createVisit');
      window.setTimeout(mutation, 0);
    },
    [clearPendingVisitCreateSelection, closeFn]
  );

  const onSubmit = form.handleSubmit((values) => {
    if (!values.patientId) {
      toast.error(
        t(
          'patientDetail.createVisitDialog.validation.patientRequired',
          'Patient is required'
        )
      );

      return;
    }

    if (permissions.isPermissionsReady && !hasRequiredPermission) {
      return;
    }

    const startDate = buildDateTime(values.date, values.startTime);
    const endDate = buildDateTime(values.date, values.endTime);

    if (isEditMode && editData) {
      if (
        values.dentistId !== editData.dentistId &&
        !visitsTreatmentPlansPermissions.canChangeAssignedDentist
      ) {
        return;
      }
      if (
        !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
          values.dentistId
        )
      ) {
        return;
      }

      runAfterDialogCloses(() => {
        updateVisitMutation.mutate({
          visitId: editData.id,
          patientId: values.patientId,
          body: {
            dentistId: values.dentistId,
            title: values.title || null,
            notes: values.notes || null,
            scheduledAt: startDate.toISOString(),
            endTime: endDate.toISOString()
          }
        });
      });

      return;
    }

    const createTitle =
      values.title?.trim() ||
      openOptions?.patient?.fullName?.trim() ||
      props.defaultPatient?.fullName?.trim() ||
      null;

    const selectedDentist = dentistOptions.find(
      (dentist) => dentist.id === values.dentistId
    );
    const optimisticPatientName =
      createTitle ??
      openOptions?.patient?.fullName?.trim() ??
      props.defaultPatient?.fullName?.trim() ??
      patientItems
        .find((patient) => patient.id === values.patientId)
        ?.fullName?.trim() ??
      '';

    runAfterDialogCloses(() => {
      createVisitMutation.mutate({
        patientId: values.patientId,
        dentistId: values.dentistId,
        branchId: values.branchId,
        title: createTitle,
        notes: values.notes || null,
        scheduledAt: startDate.toISOString(),
        endTime: endDate.toISOString(),
        optimisticContext: {
          patientName: optimisticPatientName,
          dentistName: selectedDentist?.user?.name ?? ''
        }
      });
    });
  });

  const selectPatientAndSubmit = useCallback(
    (patient: CreateVisitDialogPatientListItem) => {
      form.setValue('patientId', patient.id, {
        shouldValidate: true
      });
      if (!form.getValues('title')?.trim() && patient.fullName?.trim()) {
        form.setValue('title', patient.fullName.trim());
      }
      void onSubmit();
    },
    [form, onSubmit]
  );

  const canCreateVisit = useMemo(
    () =>
      permissions.isPermissionsReady &&
      visitsTreatmentPlansPermissions.canView &&
      visitsTreatmentPlansPermissions.canCreateEditForDentist(
        permissionDentistId
      ),
    [
      visitsTreatmentPlansPermissions,
      permissionDentistId,
      permissions.isPermissionsReady
    ]
  );

  const canModifyVisit = useMemo(
    () =>
      permissions.isPermissionsReady &&
      visitsTreatmentPlansPermissions.canView &&
      (isEditMode && editData
        ? visitsTreatmentPlansPermissions.canMutateVisitForDentist(
            editData.dentistId
          )
        : visitsTreatmentPlansPermissions.canCreateEditForDentist(
            permissionDentistId
          )),
    [
      visitsTreatmentPlansPermissions,
      permissionDentistId,
      editData,
      isEditMode,
      permissions.isPermissionsReady
    ]
  );

  const isPatientListUnfiltered =
    patientSearchInput.trim().length === 0 && !debouncedPatientSearch;
  const canConsiderSinglePatientAutoCreate =
    isOpen && !isEditMode && !props.isPatientContext && isPatientListUnfiltered;
  const singlePatientAutoCreateItem =
    canConsiderSinglePatientAutoCreate &&
    patientsQuery.raw?.meta.total === 1 &&
    patientItems.length === 1
      ? patientItems[0]
      : null;
  const isResolvingSinglePatientAutoCreate =
    canConsiderSinglePatientAutoCreate &&
    patientsQuery.raw === undefined &&
    patientsQuery.isLoading;
  const isWaitingForAutoCreateDentist =
    !openOptions?.dentistId && dentistsSummaryQuery.isPending;
  const isWaitingForSinglePatientAutoCreate =
    !!singlePatientAutoCreateItem &&
    (patientsQuery.isLoading ||
      isPatientSearching ||
      branchesQuery.isPending ||
      isWaitingForAutoCreateDentist ||
      !permissions.isPermissionsReady ||
      createVisitMutation.isPending ||
      updateVisitMutation.isPending);
  const canAutoCreateSinglePatientVisit =
    !!singlePatientAutoCreateItem &&
    !isWaitingForSinglePatientAutoCreate &&
    !!defaultBranchId &&
    canModifyVisit;
  const shouldHideForSinglePatientAutoCreate =
    isResolvingSinglePatientAutoCreate ||
    (!!singlePatientAutoCreateItem &&
      (isWaitingForSinglePatientAutoCreate ||
        (!!defaultBranchId && canModifyVisit) ||
        (permissions.isPermissionsReady && !hasRequiredPermission)));
  const singlePatientAutoCreateKey = useMemo(() => {
    if (!singlePatientAutoCreateItem || !defaultBranchId) {
      return null;
    }

    return [
      singlePatientAutoCreateItem.id,
      openOptions?.date?.getTime() ?? '',
      openOptions?.endDate?.getTime() ?? '',
      openOptions?.hour ?? '',
      openOptions?.minute ?? '',
      openOptions?.dentistId ?? '',
      defaultBranchId
    ].join(':');
  }, [
    defaultBranchId,
    openOptions?.date,
    openOptions?.dentistId,
    openOptions?.endDate,
    openOptions?.hour,
    openOptions?.minute,
    singlePatientAutoCreateItem
  ]);
  const singlePatientAutoCreateKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      singlePatientAutoCreateKeyRef.current = null;

      return;
    }
    if (
      !canAutoCreateSinglePatientVisit ||
      !singlePatientAutoCreateItem ||
      !singlePatientAutoCreateKey
    ) {
      return;
    }
    if (singlePatientAutoCreateKeyRef.current === singlePatientAutoCreateKey) {
      return;
    }

    singlePatientAutoCreateKeyRef.current = singlePatientAutoCreateKey;
    selectPatientAndSubmit(singlePatientAutoCreateItem);
  }, [
    canAutoCreateSinglePatientVisit,
    isOpen,
    selectPatientAndSubmit,
    singlePatientAutoCreateItem,
    singlePatientAutoCreateKey
  ]);

  return {
    isOpen,
    isEditMode,
    editData,
    isPatientContext: props.isPatientContext ?? false,
    shouldHideForSinglePatientAutoCreate,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    selectPatientAndSubmit,
    seedPatient,
    dentists: dentistOptions,
    branches: branchOptions,
    isDentistsLoading: isOpen && dentistsSummaryQuery.isPending,
    isBranchesLoading: isOpen && branchesQuery.isPending,
    isSubmitting:
      createVisitMutation.isPending || updateVisitMutation.isPending,
    isDateTimePickerOpen,
    setIsDateTimePickerOpen,
    dateTimePickerTriggerRef,
    canCreateVisit,
    canModifyVisit,
    patientList: {
      items: patientItems,
      isLoading:
        (patientsQuery.isLoading || patientCountQuery.isLoading) &&
        patientItems.length === 0,
      isFetching: patientsQuery.isLoading || isPatientSearching,
      isFetchingNextPage: patientsQuery.isLoadingNextPage,
      hasNextPage: patientsQuery.hasNextPage,
      fetchNextPage: patientsQuery.fetchNextPage,
      searchQuery: patientSearchInput,
      setSearchQuery: setPatientSearchQuery,
      emptyReason:
        patientCountQuery.raw?.meta.total === 0 ? 'noPatients' : 'noResults'
    }
  };
}
