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
import { useWatch } from 'react-hook-form';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  CREATE_VISIT_DIALOG_BRANCH_LIMIT,
  CREATE_VISIT_DIALOG_DENTIST_SUMMARY_LIMIT
} from '@/constants/core/create-visit-dialog';
import { useDefaultBranchId } from '@/hooks/common/default-branch';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import { useCreateVisitDialogPatientList } from '@/hooks/pages/_app/patient-detail/create-visit-dialog-patient-list';
import { useCreateVisitDialogSinglePatientAutoCreate } from '@/hooks/pages/_app/patient-detail/create-visit-dialog-single-patient-auto-create';
import type {
  CreateVisitDialogOpenOptions,
  CreateVisitDialogPatient
} from '@/stores/dialogs/store';
import { useDialogsStore } from '@/stores/dialogs/store';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';
import {
  buildVisitDateTime,
  getCreateVisitDialogDefaultValues
} from '@/utils/pages/_app/patient-detail/create-visit-dialog-defaults';
import {
  canModifyCreateVisitDialog,
  hasCreateVisitDialogPermission,
  resolveCreateVisitPermissionDentistId
} from '@/utils/pages/_app/patient-detail/create-visit-dialog-permissions';
import {
  resolveCreateVisitTitle,
  resolveOptimisticVisitPatientName
} from '@/utils/pages/_app/patient-detail/create-visit-dialog-submit';

interface CreateVisitDialogPropsHook {
  defaultPatientId?: string;
  defaultPatient?: CreateVisitDialogPatient | null;
  isPatientContext?: boolean;
}

interface CreateVisitDialogPatientListItem {
  id: string;
  fullName?: string;
}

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
  const setPendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.setSelection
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

  const form = useAppForm<CreateVisitDialogFormSchema>({
    defaultValues: getCreateVisitDialogDefaultValues({
      defaultPatientId,
      defaultDentistId: currentUserDentist?.id,
      defaultBranchId
    }),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const dentistIdWatch = useWatch({
    control: form.control,
    name: 'dentistId'
  });
  const isFormDirty = form.formState.isDirty;
  const permissionDentistId = useMemo(
    () =>
      resolveCreateVisitPermissionDentistId({
        isEditMode,
        editData,
        isFormDirty,
        dentistIdWatch,
        openOptions,
        currentUserDentistId: currentUserDentist?.id
      }),
    [
      currentUserDentist?.id,
      dentistIdWatch,
      editData,
      isEditMode,
      isFormDirty,
      openOptions
    ]
  );

  useEffect(() => {
    if (!isOpen) return;
    form.reset(
      getCreateVisitDialogDefaultValues({
        options: openOptions ?? undefined,
        defaultPatientId,
        defaultDentistId: currentUserDentist?.id,
        defaultBranchId
      })
    );
  }, [
    form,
    isOpen,
    openOptions,
    defaultPatientId,
    currentUserDentist?.id,
    defaultBranchId
  ]);

  const hasRequiredPermission = useMemo(
    () =>
      hasCreateVisitDialogPermission({
        isPermissionsReady: permissions.isPermissionsReady,
        visitsTreatmentPlansPermissions,
        isEditMode,
        editData,
        permissionDentistId
      }),
    [
      visitsTreatmentPlansPermissions,
      permissionDentistId,
      editData,
      isEditMode,
      permissions.isPermissionsReady
    ]
  );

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

    setPendingVisitCreateSelection(null);
    closeFn('createVisit');
    if (!permissionCloseToastShownRef.current) {
      permissionCloseToastShownRef.current = true;
      toast.error(t('patientDetail.createVisitDialog.permissionLostToast'));
    }
  }, [
    setPendingVisitCreateSelection,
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

  const patientList = useCreateVisitDialogPatientList({
    isOpen,
    isPatientContext: props.isPatientContext ?? false
  });

  const createVisitMutation = visitsHooks.useCreateVisit({
    onError: (error) => {
      setPendingVisitCreateSelection(null);
      handleError(error);
    }
  });
  const updateVisitMutation = visitsHooks.useUpdateVisit({
    onError: (error) => {
      handleError(error);
    }
  });

  const isSubmitting =
    createVisitMutation.isPending || updateVisitMutation.isPending;

  const closeDialog = () => {
    setPendingVisitCreateSelection(null);
    closeFn('createVisit');
  };

  const runAfterDialogCloses = useCallback(
    (mutation: () => void) => {
      closeFn('createVisit');
      mutation();
    },
    [closeFn]
  );

  const onSubmit = form.handleSubmit((values) => {
    if (permissions.isPermissionsReady && !hasRequiredPermission) {
      return;
    }

    const startDate = buildVisitDateTime(values.date, values.startTime);
    const endDate = buildVisitDateTime(values.date, values.endTime);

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

    const createTitle = resolveCreateVisitTitle(
      values,
      openOptions,
      props.defaultPatient
    );
    const selectedDentist = dentistOptions.find(
      (dentist) => dentist.id === values.dentistId
    );
    const optimisticPatientName = resolveOptimisticVisitPatientName({
      createTitle,
      openOptions,
      defaultPatient: props.defaultPatient,
      patientId: values.patientId,
      patientItems: patientList.patientItems
    });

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

  const canModifyVisit = useMemo(
    () =>
      canModifyCreateVisitDialog({
        isPermissionsReady: permissions.isPermissionsReady,
        visitsTreatmentPlansPermissions,
        isEditMode,
        editData,
        permissionDentistId
      }),
    [
      visitsTreatmentPlansPermissions,
      permissionDentistId,
      editData,
      isEditMode,
      permissions.isPermissionsReady
    ]
  );

  const { shouldHideForSinglePatientAutoCreate } =
    useCreateVisitDialogSinglePatientAutoCreate({
      isOpen,
      isEditMode,
      isPatientContext: props.isPatientContext ?? false,
      isPatientListUnfiltered: patientList.isPatientListUnfiltered,
      patientItems: patientList.patientItems,
      patientsQuery: patientList.patientsQuery,
      isPatientSearching: patientList.isPatientSearching,
      branchesQueryIsPending: branchesQuery.isPending,
      dentistsSummaryQueryIsPending: dentistsSummaryQuery.isPending,
      openOptions,
      defaultBranchId,
      permissionsIsReady: permissions.isPermissionsReady,
      hasRequiredPermission,
      canModifyVisit,
      isSubmitting,
      selectPatientAndSubmit
    });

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
    isSubmitting,
    isDateTimePickerOpen,
    setIsDateTimePickerOpen,
    dateTimePickerTriggerRef,
    canModifyVisit,
    patientList: {
      items: patientList.patientItems,
      isLoading:
        (patientList.patientsQuery.isLoading ||
          patientList.patientCountQuery.isLoading) &&
        patientList.patientItems.length === 0,
      isFetching:
        patientList.patientsQuery.isLoading || patientList.isPatientSearching,
      isFetchingNextPage: patientList.patientsQuery.isLoadingNextPage,
      hasNextPage: patientList.patientsQuery.hasNextPage,
      fetchNextPage: patientList.patientsQuery.fetchNextPage,
      searchQuery: patientList.patientSearchInput,
      setSearchQuery: patientList.setPatientSearchQuery,
      emptyReason:
        patientList.patientCountQuery.raw?.meta.total === 0
          ? 'noPatients'
          : 'noResults'
    }
  };
}
