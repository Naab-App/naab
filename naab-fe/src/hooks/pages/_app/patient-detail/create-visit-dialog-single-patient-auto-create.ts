import { useEffect, useMemo, useRef } from 'react';
import type { CreateVisitDialogOpenOptions } from '@/stores/dialogs/store';

interface CreateVisitDialogPatientListItem {
  id: string;
  fullName?: string;
}

interface UseCreateVisitDialogSinglePatientAutoCreateOptions {
  isOpen: boolean;
  isEditMode: boolean;
  isPatientContext: boolean;
  isPatientListUnfiltered: boolean;
  patientItems: CreateVisitDialogPatientListItem[];
  patientsQuery: {
    raw?: { meta: { total: number } };
    isLoading: boolean;
  };
  isPatientSearching: boolean;
  branchesQueryIsPending: boolean;
  dentistsSummaryQueryIsPending: boolean;
  openOptions: CreateVisitDialogOpenOptions | null | undefined;
  defaultBranchId: string | undefined;
  permissionsIsReady: boolean;
  hasRequiredPermission: boolean;
  canModifyVisit: boolean;
  createVisitMutation: Pick<UseMutationResult<unknown, unknown, unknown>, 'isPending'>;
  updateVisitMutation: Pick<UseMutationResult<unknown, unknown, unknown>, 'isPending'>;
  selectPatientAndSubmit: (patient: CreateVisitDialogPatientListItem) => void;
  visitsTreatmentPlansPermissions: VisitsTreatmentPlansPermissionsState;
}

export function useCreateVisitDialogSinglePatientAutoCreate(
  options: UseCreateVisitDialogSinglePatientAutoCreateOptions
) {
  const canConsiderSinglePatientAutoCreate =
    options.isOpen &&
    !options.isEditMode &&
    !options.isPatientContext &&
    options.isPatientListUnfiltered;
  const singlePatientAutoCreateItem =
    canConsiderSinglePatientAutoCreate &&
    options.patientsQuery.raw?.meta.total === 1 &&
    options.patientItems.length === 1
      ? options.patientItems[0]
      : null;
  const isResolvingSinglePatientAutoCreate =
    canConsiderSinglePatientAutoCreate &&
    options.patientsQuery.raw === undefined &&
    options.patientsQuery.isLoading;
  const isWaitingForAutoCreateDentist =
    !options.openOptions?.dentistId && options.dentistsSummaryQueryIsPending;
  const isWaitingForSinglePatientAutoCreate =
    !!singlePatientAutoCreateItem &&
    (options.patientsQuery.isLoading ||
      options.isPatientSearching ||
      options.branchesQueryIsPending ||
      isWaitingForAutoCreateDentist ||
      !options.permissionsIsReady ||
      options.isSubmitting);
  const canAutoCreateSinglePatientVisit =
    !!singlePatientAutoCreateItem &&
    !isWaitingForSinglePatientAutoCreate &&
    !!options.defaultBranchId &&
    options.canModifyVisit;
  const shouldHideForSinglePatientAutoCreate =
    isResolvingSinglePatientAutoCreate ||
    (!!singlePatientAutoCreateItem &&
      (isWaitingForSinglePatientAutoCreate ||
        (!!options.defaultBranchId && options.canModifyVisit) ||
        (options.permissionsIsReady && !options.hasRequiredPermission)));
  const singlePatientAutoCreateKey = useMemo(() => {
    if (!singlePatientAutoCreateItem || !options.defaultBranchId) {
      return null;
    }

    return [
      singlePatientAutoCreateItem.id,
      options.openOptions?.date?.getTime() ?? '',
      options.openOptions?.endDate?.getTime() ?? '',
      options.openOptions?.hour ?? '',
      options.openOptions?.minute ?? '',
      options.openOptions?.dentistId ?? '',
      options.defaultBranchId
    ].join(':');
  }, [
    options.defaultBranchId,
    options.openOptions?.date,
    options.openOptions?.dentistId,
    options.openOptions?.endDate,
    options.openOptions?.hour,
    options.openOptions?.minute,
    singlePatientAutoCreateItem
  ]);
  const singlePatientAutoCreateKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!options.isOpen) {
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
    options.selectPatientAndSubmit(singlePatientAutoCreateItem);
  }, [
    canAutoCreateSinglePatientVisit,
    options.isOpen,
    options.selectPatientAndSubmit,
    singlePatientAutoCreateItem,
    singlePatientAutoCreateKey
  ]);

  return { shouldHideForSinglePatientAutoCreate };
}
