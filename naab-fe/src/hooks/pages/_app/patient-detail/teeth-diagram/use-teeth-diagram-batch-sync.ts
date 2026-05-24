import {
  useCallback,
  useEffect,
  useRef,
  type Dispatch,
  type MutableRefObject,
  type RefObject,
  type SetStateAction
} from 'react';
import {
  type BatchSyncDentistContext,
  type BatchSyncResponse,
  type VisitResponse,
  hooks as visitsHooks
} from '@/lib/convex/data/visits';
import { handleError } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { usePermissions } from '@/hooks/common/permissions';
import {
  buildBatchSyncOperations,
  computeInvoicesRefetchAfterFirstTreatment,
  createEmptyPending,
  dedupePendingTreatmentsForSync,
  hasPendingChanges,
  reconcileSyncedChanges
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import type { PendingChanges } from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import { NEW_VISIT_AUTO_SAVE_DELAY_MS } from '@/hooks/pages/_app/patient-detail/teeth-diagram/constants';

interface UseTeethDiagramBatchSyncOptions {
  patientId: string;
  pendingChanges: PendingChanges;
  setPendingChanges: Dispatch<SetStateAction<PendingChanges>>;
  serverVisits: VisitResponse[];
  visits: VisitResponse[];
  selectedVisitId: string | null;
  selectedVisit: VisitResponse | null;
  setSelectedVisitId: Dispatch<SetStateAction<string | null>>;
  setSessionPriceOverridesByVisitId: Dispatch<
    SetStateAction<Record<string, Record<string, number>>>
  >;
  defaultDentistId: string | null;
  permissions: ReturnType<typeof usePermissions>;
  tempIdMapRef: RefObject<Map<string, string>>;
  visitRenderIdsRef: RefObject<Map<string, string>>;
  settleVisitIdResolutions: (
    snapshot: PendingChanges | null,
    createdVisitIdsByTempId: ReadonlyMap<string, string>
  ) => void;
  clearPendingVisitIdResolutions: () => void;
  savingSnapshotRef: MutableRefObject<PendingChanges | null>;
  syncCompletedRef: MutableRefObject<boolean>;
  batchSavePromiseRef: MutableRefObject<Promise<BatchSyncResponse> | null>;
}

export function useTeethDiagramBatchSync(options: UseTeethDiagramBatchSyncOptions) {
  const { t } = useTranslation();
  const savingSnapshotRef = options.savingSnapshotRef;
  const batchSavePromiseRef = options.batchSavePromiseRef;
  const syncCompletedRef = options.syncCompletedRef;
  const invoicesRefetchAfterFirstTreatmentRef = useRef(false);
  const removalPreAppliedPatientPriceDeltaRef = useRef(0);

  const notifyBatchSaveFailure = useCallback(
    (error: unknown) => {
      handleError(error, {
        forceToast: true,
        onUnknown: () => {
          toast.error(t('patientDetail.teethDiagram.saveFailed'));
        }
      });
    },
    [t]
  );

  const batchSyncMutation = visitsHooks.useBatchSyncVisits({
    onSuccess: (data) => {
      removalPreAppliedPatientPriceDeltaRef.current = 0;
      const snapshot = savingSnapshotRef.current;
      const createdVisitIds = data.createdVisitIds ?? [];
      const createdVisitIdsByClientTempId =
        data.createdVisitIdsByClientTempId ?? {};

      if (!snapshot) {
        invoicesRefetchAfterFirstTreatmentRef.current = false;
        options.setPendingChanges(createEmptyPending());
        options.settleVisitIdResolutions(null, options.tempIdMapRef.current);

        return;
      }

      invoicesRefetchAfterFirstTreatmentRef.current = false;
      const createdVisitIdsByTempId = new Map<string, string>();
      snapshot.createVisits.forEach((pv, index) => {
        const realId =
          createdVisitIdsByClientTempId[pv.tempId] ?? createdVisitIds[index];
        if (realId) {
          const renderId =
            options.visitRenderIdsRef.current.get(pv.tempId) ?? pv.tempId;
          options.tempIdMapRef.current.set(pv.tempId, realId);
          createdVisitIdsByTempId.set(pv.tempId, realId);
          options.visitRenderIdsRef.current.delete(pv.tempId);
          options.visitRenderIdsRef.current.set(realId, renderId);
        }
      });
      options.settleVisitIdResolutions(snapshot, createdVisitIdsByTempId);
      options.setSessionPriceOverridesByVisitId((prev) => {
        let next: Record<string, Record<string, number>> | null = null;

        snapshot.createVisits.forEach((pv) => {
          const realId = createdVisitIdsByTempId.get(pv.tempId);
          if (!realId) return;

          const source = next ?? prev;
          const tempOverrides = source[pv.tempId];
          if (!tempOverrides) return;

          if (!next) {
            next = { ...prev };
          }

          next[realId] = { ...(next[realId] ?? {}), ...tempOverrides };
          delete next[pv.tempId];
        });

        return next ?? prev;
      });

      if (options.selectedVisitId?.startsWith('temp-')) {
        const realId = options.tempIdMapRef.current.get(options.selectedVisitId);
        if (realId) {
          options.setSelectedVisitId(realId);
        }
      }

      syncCompletedRef.current = true;

      queueMicrotask(() => {
        options.setPendingChanges((prev) =>
          reconcileSyncedChanges(prev, snapshot, createdVisitIdsByTempId)
        );
        savingSnapshotRef.current = null;
        syncCompletedRef.current = false;
      });
    },
    onError: (error) => {
      options.settleVisitIdResolutions(savingSnapshotRef.current, new Map());
      savingSnapshotRef.current = null;
      syncCompletedRef.current = false;
      invoicesRefetchAfterFirstTreatmentRef.current = false;
      notifyBatchSaveFailure(error);
    }
  });

  const batchSyncMutateAsync = batchSyncMutation.mutateAsync;
  const isSaving = batchSyncMutation.isPending;
  const autoSaveDelayMs =
    options.pendingChanges.createVisits.length > 0
      ? NEW_VISIT_AUTO_SAVE_DELAY_MS
      : 0;

  const handleBatchSave = useCallback(() => {
    if (batchSavePromiseRef.current) {
      return batchSavePromiseRef.current;
    }

    const addTreatmentsForSync = dedupePendingTreatmentsForSync(
      options.pendingChanges
    );

    invoicesRefetchAfterFirstTreatmentRef.current =
      computeInvoicesRefetchAfterFirstTreatment(
        options.pendingChanges,
        addTreatmentsForSync,
        options.serverVisits
      );

    savingSnapshotRef.current = options.pendingChanges;
    syncCompletedRef.current = false;

    const operations = buildBatchSyncOperations(options.pendingChanges);

    let dentistContext: BatchSyncDentistContext | null = null;
    const visitDentistId =
      options.selectedVisit?.dentistId ?? options.defaultDentistId;
    if (visitDentistId && options.permissions.dentistId) {
      dentistContext = {
        myDentistId: options.permissions.dentistId,
        visitDentistId,
        commissionRate: options.permissions.commissionRate
      };
    }

    const savePromise = batchSyncMutateAsync({
      patientId: options.patientId,
      operations,
      syncInvoices: true,
      dentistContext,
      preAppliedPatientPriceDelta:
        removalPreAppliedPatientPriceDeltaRef.current,
      optimisticVisits: options.visits
    }).finally(() => {
      batchSavePromiseRef.current = null;
    });

    batchSavePromiseRef.current = savePromise;

    return savePromise;
  }, [
    batchSyncMutateAsync,
    options.defaultDentistId,
    options.patientId,
    options.pendingChanges,
    options.permissions.commissionRate,
    options.permissions.dentistId,
    options.selectedVisit?.dentistId,
    options.serverVisits,
    options.visits
  ]);

  const unsavedChanges = hasPendingChanges(options.pendingChanges);

  useEffect(() => {
    if (!unsavedChanges) return;
    if (isSaving) return;

    const timeoutId = window.setTimeout(() => {
      handleBatchSave().catch(() => undefined);
    }, autoSaveDelayMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    autoSaveDelayMs,
    handleBatchSave,
    isSaving,
    options.pendingChanges.addTreatments.length,
    options.pendingChanges.createVisits.length,
    options.pendingChanges.updateVisits.length,
    options.selectedVisitId,
    unsavedChanges
  ]);

  const handleDiscardChanges = useCallback(() => {
    removalPreAppliedPatientPriceDeltaRef.current = 0;

    options.setPendingChanges(createEmptyPending());
    options.setSessionPriceOverridesByVisitId({});
    savingSnapshotRef.current = null;
    syncCompletedRef.current = false;
    options.tempIdMapRef.current.clear();
    batchSavePromiseRef.current = null;
    options.clearPendingVisitIdResolutions();
    const firstServerVisit = options.serverVisits[0];
    if (firstServerVisit && options.selectedVisitId?.startsWith('temp-')) {
      options.setSelectedVisitId(firstServerVisit.id);
    }
  }, [
    options.clearPendingVisitIdResolutions,
    options.selectedVisitId,
    options.serverVisits,
    options.setPendingChanges,
    options.setSelectedVisitId,
    options.setSessionPriceOverridesByVisitId,
    options.tempIdMapRef
  ]);

  return {
    savingSnapshotRef,
    syncCompletedRef,
    batchSavePromiseRef,
    removalPreAppliedPatientPriceDeltaRef,
    handleBatchSave,
    handleDiscardChanges,
    isSaving,
    hasUnsavedChanges: unsavedChanges
  };
}
