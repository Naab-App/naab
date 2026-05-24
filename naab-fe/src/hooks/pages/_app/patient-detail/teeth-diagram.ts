import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BatchSyncResponse,
  DentitionMode,
  VisitListFilters,
  VisitResponse
} from '@/lib/convex/data/visits';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import { useSyncOptimisticVisitInvoiceTotals } from '@/lib/convex/data/visits/hooks';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { createEmptyPending } from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import type { PendingChanges } from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import { buildSessionPriceOverrides } from '@/hooks/pages/_app/patient-detail/teeth-diagram/session-price-overrides';
import { buildToothTreatmentMap } from '@/hooks/pages/_app/patient-detail/teeth-diagram/tooth-treatment-map';
import { useTeethDiagramBatchSync } from '@/hooks/pages/_app/patient-detail/teeth-diagram/use-teeth-diagram-batch-sync';
import { useTeethDiagramCatalog } from '@/hooks/pages/_app/patient-detail/teeth-diagram/use-teeth-diagram-catalog';
import { useTeethDiagramPriceOverride } from '@/hooks/pages/_app/patient-detail/teeth-diagram/use-teeth-diagram-price-override';
import type { PriceOverrideState } from '@/hooks/pages/_app/patient-detail/teeth-diagram/use-teeth-diagram-price-override';
import { useTeethDiagramStockHandlers } from '@/hooks/pages/_app/patient-detail/teeth-diagram/use-teeth-diagram-stock-handlers';
import { useTeethDiagramTreatmentHandlers } from '@/hooks/pages/_app/patient-detail/teeth-diagram/use-teeth-diagram-treatment-handlers';
import { useTeethDiagramVisitHandlers } from '@/hooks/pages/_app/patient-detail/teeth-diagram/use-teeth-diagram-visit-handlers';
import { useVisitIdResolution } from '@/hooks/pages/_app/patient-detail/teeth-diagram/use-visit-id-resolution';
import { isVisitEditLocked } from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-edit-lock';
import { buildOptimisticVisits } from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model-optimistic';
import {
  getVisitDentition,
  getVisitSortTimestamp,
  pickFallbackVisitWhenCurrentMissing
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';
import type { ToothTreatmentMap } from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';
import { useUserPreferencesStore } from '@/stores/user-preferences';

export type { PriceOverrideState };

export type TeethDiagramHook = ReturnType<typeof useTeethDiagram>;

export function useTeethDiagram(patientDetail: PatientDetailHook) {
  const patientId = patientDetail.patientId;
  const patientDefaultDentition: DentitionMode = patientDetail.patient.isChild
    ? 'child'
    : 'adult';
  const initializedPatientIdRef = useRef(patientId);

  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(null);
  const [selectedToothNumber, setSelectedToothNumber] = useState<number | null>(
    null
  );
  const [sessionPriceOverridesByVisitId, setSessionPriceOverridesByVisitId] =
    useState<Record<string, Record<string, number>>>({});
  const [pendingChanges, setPendingChanges] =
    useState<PendingChanges>(createEmptyPending());
  const [visitFilters, setVisitFilters] = useState<VisitListFilters>({});

  const pendingChangesRef = useRef<PendingChanges>(createEmptyPending());
  pendingChangesRef.current = pendingChanges;

  const triggerBatchSaveRef = useRef<() => void>(() => undefined);
  const savingSnapshotRef = useRef<PendingChanges | null>(null);
  const batchSavePromiseRef = useRef<Promise<BatchSyncResponse> | null>(null);
  const syncCompletedRef = useRef(false);

  const visitIdResolution = useVisitIdResolution(
    patientId,
    pendingChangesRef,
    savingSnapshotRef,
    batchSavePromiseRef,
    () => {
      triggerBatchSaveRef.current();
    }
  );

  const catalog = useTeethDiagramCatalog();
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);

  const previousVisitsRef = useRef<VisitResponse[] | null>(null);
  const previousPriceOverridesRef = useRef<Map<string, number> | null>(null);
  const previousToothTreatmentMapRef = useRef<ToothTreatmentMap | null>(null);

  useEffect(() => {
    if (initializedPatientIdRef.current === patientId) {
      return;
    }

    initializedPatientIdRef.current = patientId;
    setSelectedVisitId(null);
    setSelectedToothNumber(null);
    setPendingChanges(createEmptyPending());
    pendingChangesRef.current = createEmptyPending();
    setSessionPriceOverridesByVisitId({});
    catalog.setCatalogSearch('');
    setVisitFilters({});
  }, [catalog.setCatalogSearch, patientId]);

  const visitsQuery = visitsHooks.useGetVisits(
    {
      patientId,
      limit: 500,
      ...visitFilters
    },
    {
      staleWhileRevalidate: true
    }
  );
  const allVisitsQuery = visitsHooks.useGetVisits(
    { patientId, limit: 500 },
    { staleWhileRevalidate: true }
  );
  const allPatientVisits = useMemo(
    () => allVisitsQuery.data?.data ?? [],
    [allVisitsQuery.data]
  );
  const toothHistoryQuery = visitsHooks.useGetToothHistory(patientId);

  const serverVisits = useMemo(
    () => visitsQuery.data?.data ?? [],
    [visitsQuery.data]
  );

  const visits = useMemo(
    () =>
      buildOptimisticVisits({
        serverVisits,
        previousVisits: previousVisitsRef.current,
        pendingChanges,
        savingSnapshot: savingSnapshotRef.current,
        syncCompleted: syncCompletedRef.current,
        createdVisitIdsByTempId: visitIdResolution.tempIdMapRef.current,
        treatmentsCatalogMap: catalog.treatmentsCatalogMap,
        dentistOptions: catalog.dentistOptions,
        patientDefaultDentition
      }),
    [
      catalog.dentistOptions,
      catalog.treatmentsCatalogMap,
      patientDefaultDentition,
      pendingChanges,
      serverVisits,
      visitIdResolution.tempIdMapRef
    ]
  );

  useSyncOptimisticVisitInvoiceTotals(visits);

  const selectedVisit = useMemo(
    () => visits.find((v) => v.id === selectedVisitId) ?? null,
    [visits, selectedVisitId]
  );

  const batchSync = useTeethDiagramBatchSync({
    patientId,
    pendingChanges,
    setPendingChanges,
    serverVisits,
    visits,
    selectedVisitId,
    selectedVisit,
    setSelectedVisitId,
    setSessionPriceOverridesByVisitId,
    defaultDentistId: catalog.defaultDentistId,
    permissions,
    tempIdMapRef: visitIdResolution.tempIdMapRef,
    visitRenderIdsRef: visitIdResolution.visitRenderIdsRef,
    settleVisitIdResolutions: visitIdResolution.settleVisitIdResolutions,
    clearPendingVisitIdResolutions:
      visitIdResolution.clearPendingVisitIdResolutions,
    savingSnapshotRef,
    syncCompletedRef,
    batchSavePromiseRef
  });

  triggerBatchSaveRef.current = () => {
    batchSync.handleBatchSave().catch(() => undefined);
  };

  const priceOverride = useTeethDiagramPriceOverride({
    selectedVisit,
    setSessionPriceOverridesByVisitId
  });

  const visitHandlers = useTeethDiagramVisitHandlers({
    patientId,
    patientDefaultDentition,
    selectedVisitId,
    setSelectedVisitId,
    setSelectedToothNumber,
    visits,
    setPendingChanges,
    setSessionPriceOverridesByVisitId,
    defaultBranchId: catalog.defaultBranchId,
    defaultDentistId: catalog.defaultDentistId,
    useVisits,
    visitsTreatmentPlansPermissions,
    tempIdMapRef: visitIdResolution.tempIdMapRef,
    visitRenderIdsRef: visitIdResolution.visitRenderIdsRef,
    savingSnapshotRef: batchSync.savingSnapshotRef,
    getVisitIdResolution: visitIdResolution.getVisitIdResolution,
    settleVisitIdResolution: visitIdResolution.settleVisitIdResolution
  });

  const treatmentHandlers = useTeethDiagramTreatmentHandlers({
    patientId,
    patientDefaultDentition,
    selectedVisitId,
    setSelectedVisitId,
    visits,
    setPendingChanges,
    treatmentsCatalogMap: catalog.treatmentsCatalogMap,
    sessionPriceOverridesByVisitId,
    defaultBranchId: catalog.defaultBranchId,
    defaultDentistId: catalog.defaultDentistId,
    useVisits,
    visitsTreatmentPlansPermissions,
    visitRenderIdsRef: visitIdResolution.visitRenderIdsRef,
    removalPreAppliedPatientPriceDeltaRef:
      batchSync.removalPreAppliedPatientPriceDeltaRef
  });

  const stockHandlers = useTeethDiagramStockHandlers({
    setPendingChanges
  });

  const activeDentition = selectedVisit
    ? getVisitDentition(selectedVisit)
    : patientDefaultDentition;

  useEffect(() => {
    if (!selectedVisitId || selectedVisitId.startsWith('temp-')) {
      return;
    }

    const selectionInvalid =
      pendingChanges.deleteVisitIds.includes(selectedVisitId) ||
      (!visits.some((visit) => visit.id === selectedVisitId) &&
        !visitsQuery.isLoading);

    if (!selectionInvalid) {
      return;
    }

    const nextId = pickFallbackVisitWhenCurrentMissing(
      selectedVisitId,
      visits,
      allPatientVisits
    );
    setSelectedVisitId(nextId);
    setSelectedToothNumber(null);
  }, [
    allPatientVisits,
    pendingChanges.deleteVisitIds,
    selectedVisitId,
    visits,
    visitsQuery.isLoading
  ]);

  useEffect(() => {
    if (visits.length === 0 || selectedVisitId) {
      return;
    }

    const sortedVisits = [...visits].sort((a, b) => {
      return getVisitSortTimestamp(a) - getVisitSortTimestamp(b);
    });
    const firstVisit = sortedVisits[0];
    if (firstVisit) {
      setSelectedVisitId(firstVisit.id);
    }
  }, [selectedVisitId, visits]);

  useEffect(() => {
    setSelectedToothNumber(null);
  }, [activeDentition]);

  const priceOverrides = useMemo(
    () =>
      buildSessionPriceOverrides({
        selectedVisit,
        sessionPriceOverridesByVisitId,
        previousOverrides: previousPriceOverridesRef.current
      }),
    [selectedVisit, sessionPriceOverridesByVisitId]
  );

  const toothHistory = useMemo(
    () => toothHistoryQuery.data?.data ?? [],
    [toothHistoryQuery.data]
  );

  const filteredToothHistory = useMemo(() => {
    const activeHistory = toothHistory.filter(
      (historyItem) =>
        (historyItem.visitDentition ?? 'adult') === activeDentition
    );
    if (!selectedToothNumber) return activeHistory;

    return activeHistory.filter((h) => h.toothNumber === selectedToothNumber);
  }, [activeDentition, selectedToothNumber, toothHistory]);

  const toothTreatmentMap = useMemo(
    () =>
      buildToothTreatmentMap({
        activeDentition,
        selectedVisit,
        visits,
        previousMap: previousToothTreatmentMapRef.current
      }),
    [activeDentition, selectedVisit, visits]
  );

  useEffect(() => {
    previousVisitsRef.current = visits;
  }, [visits]);

  useEffect(() => {
    previousPriceOverridesRef.current = priceOverrides;
  }, [priceOverrides]);

  useEffect(() => {
    previousToothTreatmentMapRef.current = toothTreatmentMap;
  }, [toothTreatmentMap]);

  const selectTooth = useCallback((toothNumber: number) => {
    setSelectedToothNumber((prev) =>
      prev === toothNumber ? null : toothNumber
    );
  }, []);

  const isSelectedVisitLocked = useMemo(
    () => isVisitEditLocked(selectedVisit),
    [selectedVisit]
  );

  const selectedVisitInvoiceStatus = useMemo(
    () => selectedVisit?.invoiceStatus ?? null,
    [selectedVisit]
  );

  return {
    patientId,
    patient: patientDetail.patient,

    visits,
    allPatientVisits,
    selectedVisitId,
    selectedVisit,
    activeDentition,
    getVisitRenderId: visitIdResolution.getVisitRenderId,
    resolveVisitId: visitIdResolution.resolveVisitId,
    selectVisit: visitHandlers.selectVisit,
    createVisit: visitHandlers.createVisit,
    updateVisit: visitHandlers.updateVisit,
    deleteVisit: visitHandlers.deleteVisit,
    isCreatingVisit: false,
    isSelectedVisitLocked,
    selectedVisitInvoiceStatus,
    isVisitLocked: isVisitEditLocked,

    selectedToothNumber,
    selectTooth,
    toothTreatmentMap,

    treatmentsCatalog: catalog.treatmentsCatalog,
    isTreatmentsCatalogEmpty: catalog.isTreatmentsCatalogEmpty,
    filteredCatalog: catalog.filteredCatalog,
    catalogSearch: catalog.catalogSearch,
    setCatalogSearch: catalog.setCatalogSearch,
    isCatalogFiltering: catalog.isCatalogFiltering,

    toothHistory,
    filteredToothHistory,

    priceOverrides,
    priceOverrideDialog: priceOverride.priceOverrideDialog,
    setPriceOverride: priceOverride.setPriceOverride,
    openPriceOverrideDialog: priceOverride.openPriceOverrideDialog,
    closePriceOverrideDialog: priceOverride.closePriceOverrideDialog,

    addTreatmentToTooth: treatmentHandlers.addTreatmentToTooth,
    removeToothTreatment: treatmentHandlers.removeToothTreatment,
    updateToothTreatmentPrice: treatmentHandlers.updateToothTreatmentPrice,

    addStockItem: stockHandlers.addStockItem,
    removeStockItem: stockHandlers.removeStockItem,
    updateStockItemQuantity: stockHandlers.updateStockItemQuantity,

    dentistOptions: catalog.dentistOptions,
    defaultDentistId: catalog.defaultDentistId,
    defaultBranchId: catalog.defaultBranchId,
    branchOptions: catalog.branchOptions,
    isDentistsLoading: catalog.isDentistsLoading,
    isBranchesLoading: catalog.isBranchesLoading,
    setVisitFilters,

    pendingChanges,
    hasUnsavedChanges: batchSync.hasUnsavedChanges,
    batchSave: batchSync.handleBatchSave,
    discardChanges: batchSync.handleDiscardChanges,
    isSaving: batchSync.isSaving,

    isLoading: visitsQuery.isLoading || toothHistoryQuery.isLoading,
    isVisitsLoading: visitsQuery.isLoading
  };
}
