import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import {
  type CreateVisitDialogFormSchema,
  createVisitFormSchema
} from '@/schemas/pages/_app/patient-detail/create-visit-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useDebouncer } from '@tanstack/react-pacer';
import { addMinutes, differenceInMinutes, format } from 'date-fns';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useSession } from '@/hooks/common/use-session';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import type {
  CreateVisitDialogOpenOptions,
  CreateVisitDialogPatient
} from '@/stores/dialogs/store';
import { useDialogsStore } from '@/stores/dialogs/store';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';
import { handleApiError } from '@/utils/common/handle-api-error';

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

export function useCreateVisitDialog(options: UseCreateVisitDialogOptions) {
  const { t } = useTranslation();
  const formSchema = useMemo(() => createVisitFormSchema(t), [t]);
  const sessionQuery = useSession();
  const visitLimit = useSubscriptionLimit('visits');
  const { hasAnyPermission } = usePermissions();
  const canCreateVisit = hasAnyPermission([
    PERMISSIONS.MY_VISITS_CREATE,
    PERMISSIONS.OTHER_VISITS_CREATE
  ]);
  const canUpdateVisit = hasAnyPermission([
    PERMISSIONS.MY_VISITS_UPDATE,
    PERMISSIONS.OTHER_VISITS_UPDATE
  ]);

  const isOpen = useDialogsStore((state) => state.isOpen('createVisit'));
  const openFn = useDialogsStore((state) => state.open);
  const closeFn = useDialogsStore((state) => state.close);
  const openOptions = useDialogsStore((state) => state.getData('createVisit'));
  const extras = useDialogsStore((state) => state.getExtras('createVisit'));
  const clearPendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.clearSelection
  );
  const isEditMode = extras?.isEditMode ?? false;

  const openDialog = (payload?: CreateVisitDialogOpenOptions) =>
    openFn('createVisit', payload);
  const editData = openOptions?.editData ?? null;
  const defaultPatientId =
    options.defaultPatientId ?? options.defaultPatient?.id;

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
    resolver: zodResolver(formSchema) as never,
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

  const seedPatient = useMemo(() => {
    const patient = openOptions?.patient ?? options.defaultPatient ?? null;
    if (!patient) return null;

    return {
      id: patient.id,
      fullName: patient.fullName,
      photoUrl: patient.photoUrl ?? null,
      customId: patient.customId ?? null
    };
  }, [openOptions?.patient, options.defaultPatient]);

  const PAGE_SIZE = 20;
  const [patientSearchInput, setPatientSearchInput] = useState('');
  const [debouncedPatientSearch, setDebouncedPatientSearch] = useState('');

  const patientSearchDebouncer = useDebouncer(
    (value: string) => {
      setDebouncedPatientSearch(value);
    },
    { wait: SEARCH_INPUT_DEBOUNCE_MS },
    () => null
  );

  const patientsQuery = api.patients.hooks.useInfinitePatientsSummary(
    debouncedPatientSearch,
    { enabled: isOpen && !options.isPatientContext, limit: PAGE_SIZE }
  );

  const patientItems = useMemo(
    () => patientsQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [patientsQuery.data?.pages]
  );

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

  const createVisitMutation = api.visits.hooks.useCreateVisit({
    onSuccess: () => {
      closeFn('createVisit');
    },
    onError: (error) => {
      clearPendingVisitCreateSelection();
      handleApiError(error);
    }
  });

  const updateVisitMutation = api.visits.hooks.useUpdateVisit({
    onSuccess: () => {
      closeFn('createVisit');
    }
  });

  const closeDialog = () => {
    clearPendingVisitCreateSelection();
    closeFn('createVisit');
  };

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

    const startDate = buildDateTime(values.date, values.startTime);
    const endDate = buildDateTime(values.date, values.endTime);

    if (isEditMode && editData) {
      closeFn('createVisit');
      updateVisitMutation.mutate(
        {
          visitId: editData.id,
          body: {
            dentistId: values.dentistId,
            title: values.title || null,
            notes: values.notes || null,
            scheduledAt: startDate.toISOString(),
            endTime: endDate.toISOString()
          },
          patientId: values.patientId
        },
        { onError: (error) => handleApiError(error) }
      );
    } else {
      closeFn('createVisit');
      createVisitMutation.mutate({
        patientId: values.patientId,
        dentistId: values.dentistId,
        branchId: values.branchId,
        title: values.title || null,
        notes: values.notes || null,
        scheduledAt: startDate.toISOString(),
        endTime: endDate.toISOString()
      });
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
    seedPatient,
    dentists: dentistOptions,
    branches: branchOptions,
    isDentistsLoading: dentistsSummaryQuery.isFetching,
    isBranchesLoading: branchesQuery.isFetching,
    isSubmitting:
      createVisitMutation.isPending || updateVisitMutation.isPending,
    isDateTimePickerOpen,
    setIsDateTimePickerOpen,
    dateTimePickerTriggerRef,
    visitLimit,
    isLimitReached,
    canCreateVisit,
    canModifyVisit,
    patientList: {
      items: patientItems,
      isLoading: patientsQuery.isLoading && patientItems.length === 0,
      isFetching: patientsQuery.isFetching || isPatientSearching,
      isFetchingNextPage: patientsQuery.isFetchingNextPage,
      hasNextPage: patientsQuery.hasNextPage ?? false,
      fetchNextPage: patientsQuery.fetchNextPage,
      searchQuery: patientSearchInput,
      setSearchQuery: setPatientSearchQuery
    }
  };
}
