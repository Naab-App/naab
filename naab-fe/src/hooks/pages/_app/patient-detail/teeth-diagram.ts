import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from '@/lib/convex/data/auth';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import { hooks as treatmentsHooks } from '@/lib/convex/data/treatments';
import {
  type BatchSyncDentistContext,
  type BatchSyncResponse,
  type CreateVisitRequest,
  type DentitionMode,
  type UpdateVisitRequest,
  type VisitListFilters,
  type VisitResponse,
  hooks as visitsHooks
} from '@/lib/convex/data/visits';
import { useSyncOptimisticVisitInvoiceTotals } from '@/lib/convex/data/visits/hooks';
import { handleError } from '@/lib/errors';
import { addMinutes } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { useDebounce } from '@/hooks/common/debounce';
import { useDefaultBranchId } from '@/hooks/common/default-branch';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import {
  EMPTY_PENDING,
  buildBatchSyncOperations,
  buildCreateOnlyPendingSnapshot,
  extractCreatedVisitIdsByTempId,
  pendingChangesReferencePendingCreates,
  reconcileSyncedChanges
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import type { PendingChanges } from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import {
  areNumberMapsEqual,
  areToothTreatmentMapsEqual,
  buildOptimisticVisits,
  compareTreatmentCatalogNewestFirst,
  getToothTreatmentSetAssignmentKey,
  getVisitDentition,
  getVisitSortTimestamp,
  pickFallbackVisitWhenCurrentMissing
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';
import type {
  ToothTreatmentMap,
  TreatmentCatalogItem
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';
import { usePendingAddVisitStore } from '@/stores/pending-add-visit';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { createClientId } from '@/utils/common/client-id';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import {
  getTargetToothNumbers,
  getToothSetKey,
  normalizeToothNumbers,
  normalizeTreatmentScope,
  resolvePlacementPayload,
  resolvePlacementTarget
} from '@/utils/common/treatment-scope';

function isVisitEditLocked(_visit: VisitResponse | null): boolean {
  return false;
}

export interface PriceOverrideState {
  treatmentId: string;
  treatmentName: string;
  originalPrice: number;
  overriddenPrice: number | null;
}

interface PendingVisitIdResolution {
  promise: Promise<string | null>;
  resolve: (visitId: string | null) => void;
}

const DEFAULT_CREATED_VISIT_DURATION_MINUTES = 15;
const NEW_VISIT_AUTO_SAVE_DELAY_MS = 220;
const BATCH_SAVE_FAILURE_COOLDOWN_MS = 5000;

function generateTempId(): string {
  return `temp-${createClientId()}`;
}

export type TeethDiagramHook = ReturnType<typeof useTeethDiagram>;

export function useTeethDiagram(patientDetail: PatientDetailHook) {
  const { t } = useTranslation();
  const patientId = patientDetail.patientId;
  const patientDefaultDentition: DentitionMode = patientDetail.patient.isChild
    ? 'child'
    : 'adult';
  const initializedPatientIdRef = useRef(patientId);

  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(null);
  const [selectedToothNumber, setSelectedToothNumber] = useState<number | null>(
    null
  );

  useEffect(() => {
    if (initializedPatientIdRef.current === patientId) {
      return;
    }

    initializedPatientIdRef.current = patientId;
    setSelectedVisitId(null);
    setSelectedToothNumber(null);
    setPendingChanges(EMPTY_PENDING);
    pendingChangesRef.current = EMPTY_PENDING;
    setSessionPriceOverridesByVisitId({});
    setCatalogSearch('');
    setVisitFilters({});
  }, [patientId]);

  const [catalogSearch, setCatalogSearch] = useState('');
  const debouncedCatalogSearch = useDebounce(
    catalogSearch,
    SEARCH_INPUT_DEBOUNCE_MS
  );
  const [priceOverrideDialog, setPriceOverrideDialog] =
    useState<PriceOverrideState | null>(null);
  const [sessionPriceOverridesByVisitId, setSessionPriceOverridesByVisitId] =
    useState<Record<string, Record<string, number>>>({});

  const [pendingChanges, setPendingChanges] =
    useState<PendingChanges>(EMPTY_PENDING);
  const [visitFilters, setVisitFilters] = useState<VisitListFilters>({});
  const tempIdMapRef = useRef<Map<string, string>>(new Map());
  const visitRenderIdsRef = useRef<Map<string, string>>(new Map());
  const savingSnapshotRef = useRef<PendingChanges | null>(null);
  const batchSyncOnSuccessModeRef = useRef<'full' | 'create-only'>('full');
  const pendingChangesRef = useRef<PendingChanges>(EMPTY_PENDING);
  const batchSavePromiseRef = useRef<Promise<BatchSyncResponse> | null>(null);
  const batchSaveFailureCooldownUntilRef = useRef(0);
  const pendingVisitIdResolutionsRef = useRef<
    Map<string, PendingVisitIdResolution>
  >(new Map());
  const removalPreAppliedPatientPriceDeltaRef = useRef(0);
  const syncCompletedRef = useRef(false);
  const previousVisitsRef = useRef<VisitResponse[] | null>(null);
  const previousPriceOverridesRef = useRef<Map<string, number> | null>(null);
  const previousToothTreatmentMapRef = useRef<ToothTreatmentMap | null>(null);

  pendingChangesRef.current = pendingChanges;

  const getVisitIdResolution = useCallback((tempId: string) => {
    const existing = pendingVisitIdResolutionsRef.current.get(tempId);
    if (existing) {
      return existing;
    }

    let resolve!: (visitId: string | null) => void;
    const promise = new Promise<string | null>((promiseResolve) => {
      resolve = promiseResolve;
    });
    const resolution = { promise, resolve };
    pendingVisitIdResolutionsRef.current.set(tempId, resolution);

    return resolution;
  }, []);

  const settleVisitIdResolution = useCallback(
    (tempId: string, visitId: string | null) => {
      const resolution = pendingVisitIdResolutionsRef.current.get(tempId);
      if (!resolution) {
        return;
      }

      resolution.resolve(visitId);
      pendingVisitIdResolutionsRef.current.delete(tempId);
    },
    []
  );

  const settleVisitIdResolutions = useCallback(
    (
      snapshot: PendingChanges | null,
      createdVisitIdsByTempId: ReadonlyMap<string, string>
    ) => {
      if (!snapshot) {
        for (const [
          tempId,
          resolution
        ] of pendingVisitIdResolutionsRef.current) {
          resolution.resolve(createdVisitIdsByTempId.get(tempId) ?? null);
        }
        pendingVisitIdResolutionsRef.current.clear();

        return;
      }

      for (const pendingVisit of snapshot.createVisits) {
        settleVisitIdResolution(
          pendingVisit.tempId,
          createdVisitIdsByTempId.get(pendingVisit.tempId) ?? null
        );
      }
    },
    [settleVisitIdResolution]
  );

  const clearPendingVisitIdResolutions = useCallback(() => {
    for (const resolution of pendingVisitIdResolutionsRef.current.values()) {
      resolution.resolve(null);
    }
    pendingVisitIdResolutionsRef.current.clear();
  }, []);

  useEffect(() => {
    tempIdMapRef.current.clear();
    visitRenderIdsRef.current.clear();
    clearPendingVisitIdResolutions();
  }, [clearPendingVisitIdResolutions, patientId]);

  const sessionQuery = useSession();
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const currentUserId = sessionQuery.data?.user?.id;
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);

  const dentistsSummaryQuery = dentistsHooks.useGetDentistsSummary({
    page: 1,
    limit: 100
  });
  const branchesQuery = branchesHooks.useGetBranches({
    limit: 100,
    isActive: true
  });

  const dentistOptions = useMemo(
    () =>
      (dentistsSummaryQuery.data?.data ?? []).filter(
        (dentist) => dentist.isArchived !== true
      ),
    [dentistsSummaryQuery.data?.data]
  );
  const branchOptions = useMemo(
    () => branchesQuery.data?.data ?? [],
    [branchesQuery.data?.data]
  );

  const defaultDentistId = useMemo(() => {
    if (!currentUserId) return null;

    return (
      dentistOptions.find((d) => d.userId === currentUserId)?.id ??
      dentistOptions[0]?.id ??
      null
    );
  }, [currentUserId, dentistOptions]);

  const defaultBranchId = useDefaultBranchId(branchOptions) ?? null;

  const consumePendingAddVisit = usePendingAddVisitStore(
    (state) => state.consumePending
  );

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
  const debouncedCatalogSearchValue = debouncedCatalogSearch.trim();
  const hasDebouncedCatalogSearch = debouncedCatalogSearchValue.length > 0;
  const allTreatmentsCatalogQuery = treatmentsHooks.useGetTreatmentsSummary(
    undefined,
    {
      staleWhileRevalidate: true
    }
  );
  const treatmentsCatalogQuery = treatmentsHooks.useGetTreatmentsSummary(
    {
      isActive: true
    },
    {
      staleWhileRevalidate: true
    }
  );
  const filteredTreatmentsCatalogQuery =
    treatmentsHooks.useGetTreatmentsSummary(
      {
        isActive: true,
        search: debouncedCatalogSearchValue
      },
      {
        enabled: hasDebouncedCatalogSearch,
        staleWhileRevalidate: true
      }
    );

  const serverVisits = useMemo(
    () => visitsQuery.data?.data ?? [],
    [visitsQuery.data]
  );

  const treatmentsCatalog = useMemo<TreatmentCatalogItem[]>(() => {
    const data = treatmentsCatalogQuery.data?.data ?? [];

    return [...data].sort(compareTreatmentCatalogNewestFirst);
  }, [treatmentsCatalogQuery.data]);
  const isTreatmentsCatalogEmpty =
    (allTreatmentsCatalogQuery.data?.data.length ??
      treatmentsCatalog.length) === 0;

  const treatmentsCatalogMap = useMemo(
    () => new Map(treatmentsCatalog.map((t) => [t.id, t])),
    [treatmentsCatalog]
  );

  const visits = useMemo(
    () =>
      buildOptimisticVisits({
        serverVisits,
        previousVisits: previousVisitsRef.current,
        pendingChanges,
        savingSnapshot: savingSnapshotRef.current,
        syncCompleted: syncCompletedRef.current,
        createdVisitIdsByTempId: tempIdMapRef.current,
        treatmentsCatalogMap,
        dentistOptions,
        patientDefaultDentition
      }),
    [
      serverVisits,
      pendingChanges,
      treatmentsCatalogMap,
      dentistOptions,
      patientDefaultDentition
    ]
  );

  useSyncOptimisticVisitInvoiceTotals(visits, patientId);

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
    selectedVisitId,
    visits,
    allPatientVisits,
    pendingChanges.deleteVisitIds,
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
  }, [visits, selectedVisitId]);

  const selectedVisit = useMemo(
    () => visits.find((v) => v.id === selectedVisitId) ?? null,
    [visits, selectedVisitId]
  );
  const activeDentition = selectedVisit
    ? getVisitDentition(selectedVisit)
    : patientDefaultDentition;

  useEffect(() => {
    setSelectedToothNumber(null);
  }, [activeDentition]);

  const priceOverrides = useMemo(() => {
    if (!selectedVisit) {
      const nextPriceOverrides = new Map<string, number>();
      const previousPriceOverrides = previousPriceOverridesRef.current;

      if (
        previousPriceOverrides &&
        areNumberMapsEqual(previousPriceOverrides, nextPriceOverrides)
      ) {
        return previousPriceOverrides;
      }

      return nextPriceOverrides;
    }

    const nextPriceOverrides = new Map(
      Object.entries(sessionPriceOverridesByVisitId[selectedVisit.id] ?? {})
    );

    const previousPriceOverrides = previousPriceOverridesRef.current;

    if (
      previousPriceOverrides &&
      areNumberMapsEqual(previousPriceOverrides, nextPriceOverrides)
    ) {
      return previousPriceOverrides;
    }

    return nextPriceOverrides;
  }, [selectedVisit, sessionPriceOverridesByVisitId]);

  const toothHistory = useMemo(
    () => toothHistoryQuery.data?.data ?? [],
    [toothHistoryQuery.data]
  );

  const filteredCatalog = useMemo<TreatmentCatalogItem[]>(() => {
    if (!hasDebouncedCatalogSearch) {
      return treatmentsCatalog;
    }

    const data = filteredTreatmentsCatalogQuery.data?.data ?? [];

    return [...data].sort(compareTreatmentCatalogNewestFirst);
  }, [
    filteredTreatmentsCatalogQuery.data,
    hasDebouncedCatalogSearch,
    treatmentsCatalog
  ]);

  const isCatalogFiltering =
    catalogSearch !== debouncedCatalogSearch ||
    allTreatmentsCatalogQuery.isLoading ||
    treatmentsCatalogQuery.isLoading ||
    (hasDebouncedCatalogSearch && filteredTreatmentsCatalogQuery.isLoading);

  const filteredToothHistory = useMemo(() => {
    const activeHistory = toothHistory.filter(
      (historyItem) =>
        (historyItem.visitDentition ?? 'adult') === activeDentition
    );
    if (!selectedToothNumber) return activeHistory;

    return activeHistory.filter((h) => h.toothNumber === selectedToothNumber);
  }, [activeDentition, toothHistory, selectedToothNumber]);

  const toothTreatmentMap = useMemo(() => {
    const map: ToothTreatmentMap = {};

    if (selectedVisit) {
      for (const tt of selectedVisit.toothTreatments) {
        const toothNumbers = normalizeToothNumbers(
          tt.toothNumber,
          tt.toothNumbers
        );
        for (const toothNumber of toothNumbers) {
          if (!map[toothNumber]) {
            map[toothNumber] = { color: tt.treatmentColor, treatmentIds: [] };
          }
          map[toothNumber].treatmentIds.push(tt.id);
          map[toothNumber].color = tt.treatmentColor;
        }
      }
    } else {
      const sortedVisits = [...visits].sort((a, b) => {
        return getVisitSortTimestamp(a) - getVisitSortTimestamp(b);
      });

      for (const v of sortedVisits) {
        if (getVisitDentition(v) !== activeDentition) {
          continue;
        }
        for (const tt of v.toothTreatments) {
          const toothNumbers = normalizeToothNumbers(
            tt.toothNumber,
            tt.toothNumbers
          );
          for (const toothNumber of toothNumbers) {
            if (!map[toothNumber]) {
              map[toothNumber] = {
                color: tt.treatmentColor,
                treatmentIds: []
              };
            }
            map[toothNumber].treatmentIds.push(tt.id);
            map[toothNumber].color = tt.treatmentColor;
          }
        }
      }
    }

    const previousToothTreatmentMap = previousToothTreatmentMapRef.current;

    if (
      previousToothTreatmentMap &&
      areToothTreatmentMapsEqual(previousToothTreatmentMap, map)
    ) {
      return previousToothTreatmentMap;
    }

    return map;
  }, [activeDentition, selectedVisit, visits]);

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
        setPendingChanges(EMPTY_PENDING);
        settleVisitIdResolutions(null, tempIdMapRef.current);

        return;
      }

      const createdVisitIdsByTempId = new Map<string, string>();
      snapshot.createVisits.forEach((pv, index) => {
        const realId =
          createdVisitIdsByClientTempId[pv.tempId] ?? createdVisitIds[index];
        if (realId) {
          const renderId =
            visitRenderIdsRef.current.get(pv.tempId) ?? pv.tempId;
          tempIdMapRef.current.set(pv.tempId, realId);
          createdVisitIdsByTempId.set(pv.tempId, realId);
          visitRenderIdsRef.current.delete(pv.tempId);
          visitRenderIdsRef.current.set(realId, renderId);
        }
      });
      settleVisitIdResolutions(snapshot, createdVisitIdsByTempId);
      setSessionPriceOverridesByVisitId((prev) => {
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

      if (selectedVisitId?.startsWith('temp-')) {
        const realId = tempIdMapRef.current.get(selectedVisitId);
        if (realId) {
          setSelectedVisitId(realId);
        }
      }

      if (batchSyncOnSuccessModeRef.current === 'create-only') {
        batchSyncOnSuccessModeRef.current = 'full';
        syncCompletedRef.current = false;

        return;
      }

      syncCompletedRef.current = true;

      queueMicrotask(() => {
        setPendingChanges((prev) =>
          reconcileSyncedChanges(prev, snapshot, createdVisitIdsByTempId)
        );
        savingSnapshotRef.current = null;
        syncCompletedRef.current = false;
      });
    },
    onError: (error) => {
      batchSaveFailureCooldownUntilRef.current =
        Date.now() + BATCH_SAVE_FAILURE_COOLDOWN_MS;
      settleVisitIdResolutions(savingSnapshotRef.current, new Map());
      savingSnapshotRef.current = null;
      syncCompletedRef.current = false;
      notifyBatchSaveFailure(error);
    }
  });

  const handleSelectVisit = useCallback((visitId: string | null) => {
    const resolvedVisitId = visitId?.startsWith('temp-')
      ? (tempIdMapRef.current.get(visitId) ?? visitId)
      : visitId;

    setSelectedVisitId(resolvedVisitId);
    setSelectedToothNumber(null);
  }, []);

  const getVisitRenderId = useCallback((visitId: string) => {
    return visitRenderIdsRef.current.get(visitId) ?? visitId;
  }, []);

  const handleSelectTooth = useCallback((toothNumber: number) => {
    setSelectedToothNumber((prev) =>
      prev === toothNumber ? null : toothNumber
    );
  }, []);

  const resolveTargetVisitForPlacement = useCallback(() => {
    let targetVisitId = selectedVisitId;
    let targetVisit: VisitResponse | null =
      visits.find((v) => v.id === targetVisitId) ?? null;

    if (!targetVisitId) {
      const draftVisit = visits.find(
        (v) =>
          v.status === 'draft' &&
          getVisitDentition(v) === patientDefaultDentition
      );
      if (draftVisit) {
        targetVisitId = draftVisit.id;
        targetVisit = draftVisit;
      }
    }

    return { targetVisitId, targetVisit };
  }, [patientDefaultDentition, selectedVisitId, visits]);

  const canPlaceTreatmentAtTooth = useCallback(
    (
      treatment: Pick<TreatmentCatalogItem, 'id' | 'scope'>,
      anchorToothNumber: number
    ) => {
      const { targetVisitId, targetVisit } = resolveTargetVisitForPlacement();
      if (!targetVisitId) {
        return true;
      }

      const dentition = targetVisit
        ? getVisitDentition(targetVisit)
        : patientDefaultDentition;
      const scope = normalizeTreatmentScope(treatment.scope);
      const target = resolvePlacementTarget(
        scope,
        anchorToothNumber,
        dentition
      );
      const payload = resolvePlacementPayload(target);
      const assignmentKey = getToothTreatmentSetAssignmentKey(
        payload.toothNumbers,
        treatment.id
      );

      const hasExistingAssignment = targetVisit?.toothTreatments.some(
        (tt) =>
          getToothTreatmentSetAssignmentKey(
            normalizeToothNumbers(tt.toothNumber, tt.toothNumbers),
            tt.treatmentId
          ) === assignmentKey
      );
      if (hasExistingAssignment) {
        return false;
      }

      return !pendingChanges.addTreatments.some((pendingTreatment) => {
        if (
          pendingTreatment.visitId !== targetVisitId ||
          pendingTreatment.body.treatmentId !== treatment.id
        ) {
          return false;
        }

        const pendingNumbers = normalizeToothNumbers(
          pendingTreatment.body.toothNumber,
          pendingTreatment.body.toothNumbers
        );

        return (
          getToothSetKey(pendingNumbers) ===
          getToothSetKey(payload.toothNumbers)
        );
      });
    },
    [
      patientDefaultDentition,
      pendingChanges.addTreatments,
      resolveTargetVisitForPlacement
    ]
  );

  const getPlacementToothNumbers = useCallback(
    (
      treatment: Pick<TreatmentCatalogItem, 'scope'>,
      anchorToothNumber: number
    ): number[] => {
      const { targetVisit } = resolveTargetVisitForPlacement();
      const dentition = targetVisit
        ? getVisitDentition(targetVisit)
        : patientDefaultDentition;
      const scope = normalizeTreatmentScope(treatment.scope);
      const target = resolvePlacementTarget(
        scope,
        anchorToothNumber,
        dentition
      );

      return getTargetToothNumbers(target);
    },
    [patientDefaultDentition, resolveTargetVisitForPlacement]
  );

  const handleAddTreatmentPlacement = useCallback(
    (treatmentId: string, anchorToothNumber: number) => {
      if (treatmentId.startsWith('local-treatment-')) {
        return;
      }

      const treatment = treatmentsCatalogMap.get(treatmentId);
      if (
        treatment &&
        !canPlaceTreatmentAtTooth(treatment, anchorToothNumber)
      ) {
        return;
      }

      const tempId = generateTempId();
      const queuedAtIso = new Date().toISOString();
      const treatmentSnapshot = treatment
        ? {
            name: treatment.name,
            color: treatment.color,
            code: treatment.code ?? null,
            price: treatment.price,
            scope: treatment.scope
          }
        : undefined;

      let { targetVisitId, targetVisit } = resolveTargetVisitForPlacement();

      if (!targetVisitId) {
        const draftVisit = visits.find(
          (v) =>
            v.status === 'draft' &&
            getVisitDentition(v) === patientDefaultDentition
        );
        if (draftVisit) {
          if (
            !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
              draftVisit.dentistId
            )
          ) {
            return;
          }
          targetVisitId = draftVisit.id;
          targetVisit = draftVisit;
          setSelectedVisitId(draftVisit.id);
        }
      }

      const dentition = targetVisit
        ? getVisitDentition(targetVisit)
        : patientDefaultDentition;
      const scope = normalizeTreatmentScope(treatment?.scope);
      const target = resolvePlacementTarget(
        scope,
        anchorToothNumber,
        dentition
      );
      const payload = resolvePlacementPayload(target);

      const priceOverride = targetVisitId
        ? (sessionPriceOverridesByVisitId[targetVisitId]?.[treatmentId] ?? null)
        : null;

      if (!targetVisitId) {
        const branchId = defaultBranchId;
        const dentistId = defaultDentistId;
        if (!branchId || !dentistId) return;
        if (!visitsTreatmentPlansPermissions.canCreateEditForDentist(dentistId))
          return;

        const newVisitTempId = generateTempId();
        visitRenderIdsRef.current.set(newVisitTempId, newVisitTempId);
        const now = new Date();
        const scheduledAt = useVisits ? now.toISOString() : null;
        const endTime = useVisits
          ? addMinutes(
              now,
              DEFAULT_CREATED_VISIT_DURATION_MINUTES
            ).toISOString()
          : null;
        setPendingChanges((prev) => ({
          ...prev,
          createVisits: [
            ...prev.createVisits,
            {
              tempId: newVisitTempId,
              queuedAtIso,
              data: {
                patientId,
                dentistId,
                branchId,
                treatmentPriceOverrides: {},
                scheduledAt,
                endTime,
                dentition: patientDefaultDentition
              }
            }
          ],
          addTreatments: [
            ...prev.addTreatments,
            {
              tempId,
              queuedAtIso,
              visitId: newVisitTempId,
              body: {
                toothNumber: payload.toothNumber,
                toothNumbers: payload.toothNumbers,
                scope: payload.scope,
                treatmentId,
                priceOverride
              },
              treatmentSnapshot
            }
          ]
        }));
        setSelectedVisitId(newVisitTempId);

        return;
      }

      if (
        targetVisit &&
        !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
          targetVisit.dentistId
        )
      ) {
        return;
      }

      setPendingChanges((prev) => {
        const assignmentKey = getToothTreatmentSetAssignmentKey(
          payload.toothNumbers,
          treatmentId
        );
        const hasPendingDuplicate = prev.addTreatments.some(
          (pendingTreatment) => {
            if (
              pendingTreatment.visitId !== targetVisitId ||
              pendingTreatment.body.treatmentId !== treatmentId
            ) {
              return false;
            }

            const pendingNumbers = normalizeToothNumbers(
              pendingTreatment.body.toothNumber,
              pendingTreatment.body.toothNumbers
            );

            return (
              getToothTreatmentSetAssignmentKey(pendingNumbers, treatmentId) ===
              assignmentKey
            );
          }
        );

        if (hasPendingDuplicate) {
          return prev;
        }

        return {
          ...prev,
          addTreatments: [
            ...prev.addTreatments,
            {
              tempId,
              queuedAtIso,
              visitId: targetVisitId,
              body: {
                toothNumber: payload.toothNumber,
                toothNumbers: payload.toothNumbers,
                scope: payload.scope,
                treatmentId,
                priceOverride
              },
              treatmentSnapshot
            }
          ]
        };
      });
    },
    [
      canPlaceTreatmentAtTooth,
      visitsTreatmentPlansPermissions,
      resolveTargetVisitForPlacement,
      visits,
      patientId,
      defaultBranchId,
      defaultDentistId,
      treatmentsCatalogMap,
      sessionPriceOverridesByVisitId,
      patientDefaultDentition,
      useVisits
    ]
  );

  const handleAddTreatmentToTooth = useCallback(
    (treatmentId: string, toothNumber: number) => {
      handleAddTreatmentPlacement(treatmentId, toothNumber);
    },
    [handleAddTreatmentPlacement]
  );

  const handleRemoveToothTreatment = useCallback(
    async (visitId: string, toothTreatmentId: string) => {
      if (toothTreatmentId.startsWith('temp-')) {
        setPendingChanges((prev) => ({
          ...prev,
          addTreatments: prev.addTreatments.filter(
            (t) => t.tempId !== toothTreatmentId
          )
        }));

        return;
      }

      const targetVisit = visits.find((visit) => visit.id === visitId);
      const targetTreatment = targetVisit?.toothTreatments.find(
        (treatment) => treatment.id === toothTreatmentId
      );

      if (!targetVisit || !targetTreatment) {
        return;
      }

      let queuedRemoval = false;
      setPendingChanges((prev) => {
        if (prev.removeTreatmentIds.includes(toothTreatmentId)) {
          return prev;
        }

        queuedRemoval = true;

        return {
          ...prev,
          removeTreatmentIds: [...prev.removeTreatmentIds, toothTreatmentId]
        };
      });

      if (queuedRemoval) {
        const priceDelta = -parseNumeric(targetTreatment.effectivePrice);
        removalPreAppliedPatientPriceDeltaRef.current += priceDelta;

        if (targetVisit.invoiceStatus === 'paid') {
          const amount = parseNumeric(targetTreatment.effectivePrice);
          toast.success(
            t('teethDiagram.creditToPatientAccountToast', {
              amount: formatCurrency(amount)
            })
          );
        }
      }
    },
    [visits, t, patientId]
  );

  const handleUpdateToothTreatmentPrice = useCallback(
    (_visitId: string, toothTreatmentId: string, newPrice: number | null) => {
      if (toothTreatmentId.startsWith('temp-')) {
        setPendingChanges((prev) => ({
          ...prev,
          addTreatments: prev.addTreatments.map((t) =>
            t.tempId === toothTreatmentId
              ? { ...t, body: { ...t.body, priceOverride: newPrice } }
              : t
          )
        }));
      } else {
        setPendingChanges((prev) => {
          const existing = prev.updateTreatments.find(
            (u) => u.toothTreatmentId === toothTreatmentId
          );
          if (existing) {
            return {
              ...prev,
              updateTreatments: prev.updateTreatments.map((u) =>
                u.toothTreatmentId === toothTreatmentId
                  ? { ...u, priceOverride: newPrice }
                  : u
              )
            };
          }

          return {
            ...prev,
            updateTreatments: [
              ...prev.updateTreatments,
              { toothTreatmentId, priceOverride: newPrice }
            ]
          };
        });
      }
    },
    []
  );

  const applyVisitUpdate = useCallback(
    (visitId: string, body: Partial<UpdateVisitRequest>) => {
      if (visitId.startsWith('temp-')) {
        setPendingChanges((prev) => ({
          ...prev,
          createVisits: prev.createVisits.map((cv) =>
            cv.tempId === visitId
              ? {
                  ...cv,
                  data: {
                    ...cv.data,
                    ...body,
                    status:
                      body.status === 'draft' || body.status === 'scheduled'
                        ? body.status
                        : cv.data.status
                  } as CreateVisitRequest
                }
              : cv
          )
        }));
      } else {
        setPendingChanges((prev) => {
          const existing = prev.updateVisits.find((u) => u.visitId === visitId);
          if (existing) {
            return {
              ...prev,
              updateVisits: prev.updateVisits.map((u) =>
                u.visitId === visitId
                  ? { ...u, data: { ...u.data, ...body } }
                  : u
              )
            };
          }

          return {
            ...prev,
            updateVisits: [...prev.updateVisits, { visitId, data: body }]
          };
        });
      }
    },
    []
  );

  const handleUpdateVisit = useCallback(
    (visitId: string, body: Partial<UpdateVisitRequest>) => {
      const visitRow = visits.find((v) => v.id === visitId);
      if (visitRow) {
        if (
          !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
            visitRow.dentistId
          )
        ) {
          return;
        }

        const nextDentistId =
          typeof body.dentistId === 'string'
            ? body.dentistId
            : visitRow.dentistId;

        if (
          body.dentistId !== undefined &&
          body.dentistId !== visitRow.dentistId
        ) {
          if (!visitsTreatmentPlansPermissions.canChangeAssignedDentist) {
            return;
          }

          if (
            !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
              nextDentistId
            )
          ) {
            return;
          }
        }
      }

      applyVisitUpdate(visitId, body);
    },
    [applyVisitUpdate, visitsTreatmentPlansPermissions, visits]
  );

  const handleDeleteVisit = useCallback(
    (visitId: string) => {
      const visitRow = visits.find((v) => v.id === visitId);
      if (
        visitRow &&
        !visitsTreatmentPlansPermissions.canDeleteVisitForDentist(
          visitRow.dentistId
        )
      ) {
        return;
      }

      if (selectedVisitId === visitId) {
        const sortedVisits = [...visits].sort((a, b) => {
          return getVisitSortTimestamp(a) - getVisitSortTimestamp(b);
        });
        const currentIndex = sortedVisits.findIndex((v) => v.id === visitId);
        const remainingVisits = sortedVisits.filter((v) => v.id !== visitId);

        if (remainingVisits.length > 0) {
          const newIndex = Math.min(currentIndex, remainingVisits.length - 1);
          const previousIndex = Math.max(0, newIndex - 1);
          const nextVisit =
            currentIndex > 0
              ? remainingVisits[previousIndex]
              : remainingVisits[0];
          setSelectedVisitId(nextVisit?.id ?? null);
        } else {
          setSelectedVisitId(null);
        }
      }

      if (visitId.startsWith('temp-')) {
        const wasCreateAlreadySent =
          savingSnapshotRef.current?.createVisits.some(
            (cv) => cv.tempId === visitId
          ) === true;

        if (!wasCreateAlreadySent) {
          settleVisitIdResolution(visitId, null);
        }

        setPendingChanges((prev) => ({
          ...prev,
          createVisits: prev.createVisits.filter((cv) => cv.tempId !== visitId),
          addTreatments: prev.addTreatments.filter(
            (t) => t.visitId !== visitId
          ),
          addStockItems: prev.addStockItems.filter(
            (s) => s.visitId !== visitId
          ),
          deleteVisitIds:
            wasCreateAlreadySent && !prev.deleteVisitIds.includes(visitId)
              ? [...prev.deleteVisitIds, visitId]
              : prev.deleteVisitIds
        }));
      } else {
        setPendingChanges((prev) => ({
          ...prev,
          deleteVisitIds: [...prev.deleteVisitIds, visitId],
          updateVisits: prev.updateVisits.filter((u) => u.visitId !== visitId)
        }));
      }
      setSessionPriceOverridesByVisitId((prev) => {
        if (!Object.prototype.hasOwnProperty.call(prev, visitId)) {
          return prev;
        }

        const next = { ...prev };
        delete next[visitId];

        return next;
      });
    },
    [
      settleVisitIdResolution,
      visitsTreatmentPlansPermissions,
      selectedVisitId,
      visits
    ]
  );

  const handleCreateVisit = useCallback(
    (options?: { treatmentPlanId?: string | null }) => {
      const branchId = defaultBranchId;
      const dentistId = defaultDentistId;
      if (!branchId || !dentistId) return;
      if (
        !visitsTreatmentPlansPermissions.canView ||
        !visitsTreatmentPlansPermissions.canCreateEditForDentist(dentistId)
      )
        return;

      const tempId = generateTempId();
      visitRenderIdsRef.current.set(tempId, tempId);
      const visitIdResolution = getVisitIdResolution(tempId);
      const queuedAtIso = new Date().toISOString();

      let scheduledAt: string | null = null;
      let endTime: string | null = null;

      if (useVisits) {
        const now = new Date();
        scheduledAt = now.toISOString();
        endTime = addMinutes(
          now,
          DEFAULT_CREATED_VISIT_DURATION_MINUTES
        ).toISOString();
      }

      setPendingChanges((prev) => ({
        ...prev,
        createVisits: [
          ...prev.createVisits,
          {
            tempId,
            queuedAtIso,
            data: {
              patientId,
              dentistId,
              branchId,
              treatmentPlanId: options?.treatmentPlanId ?? null,
              treatmentPriceOverrides: {},
              scheduledAt,
              endTime,
              dentition: patientDefaultDentition
            }
          }
        ]
      }));
      setSelectedVisitId(tempId);

      return {
        tempId,
        scheduledAt,
        endTime,
        visitIdPromise: visitIdResolution.promise
      };
    },
    [
      patientId,
      visitsTreatmentPlansPermissions,
      defaultBranchId,
      defaultDentistId,
      getVisitIdResolution,
      patientDefaultDentition,
      useVisits
    ]
  );

  useEffect(() => {
    if (!defaultBranchId || !defaultDentistId) return;
    if (consumePendingAddVisit(patientId)) {
      handleCreateVisit();
    }
  }, [
    consumePendingAddVisit,
    defaultBranchId,
    defaultDentistId,
    handleCreateVisit,
    patientId
  ]);

  const handleSetPriceOverride = useCallback(
    (treatmentId: string, price: number | null) => {
      if (!selectedVisit) {
        setPriceOverrideDialog(null);

        return;
      }

      const normalizedPrice =
        price === null ? null : Math.max(0, parseNumeric(price));
      setSessionPriceOverridesByVisitId((prev) => {
        const currentVisitOverrides = { ...(prev[selectedVisit.id] ?? {}) };
        if (normalizedPrice === null) {
          delete currentVisitOverrides[treatmentId];
        } else {
          currentVisitOverrides[treatmentId] = normalizedPrice;
        }

        if (Object.keys(currentVisitOverrides).length === 0) {
          if (!Object.prototype.hasOwnProperty.call(prev, selectedVisit.id)) {
            return prev;
          }

          const next = { ...prev };
          delete next[selectedVisit.id];

          return next;
        }

        return {
          ...prev,
          [selectedVisit.id]: currentVisitOverrides
        };
      });
      setPriceOverrideDialog(null);
    },
    [selectedVisit]
  );

  const openPriceOverrideDialog = useCallback((state: PriceOverrideState) => {
    setPriceOverrideDialog(state);
  }, []);

  const closePriceOverrideDialog = useCallback(() => {
    setPriceOverrideDialog(null);
  }, []);

  const handleAddStockItem = useCallback(
    (
      visitId: string,
      stockItemId: string,
      stockItemName: string,
      stockItemImageUrl: string | null | undefined,
      quantity: number
    ) => {
      const tempId = generateTempId();
      const queuedAtIso = new Date().toISOString();
      const normalizedQuantity = Math.max(1, parseNumeric(quantity));
      setPendingChanges((prev) => ({
        ...prev,
        addStockItems: [
          ...prev.addStockItems,
          {
            tempId,
            queuedAtIso,
            visitId,
            stockItemId,
            stockItemName,
            stockItemImageUrl,
            quantity: normalizedQuantity
          }
        ]
      }));
    },
    []
  );

  const handleRemoveStockItem = useCallback(
    (_visitId: string, stockItemId: string) => {
      if (stockItemId.startsWith('temp-')) {
        setPendingChanges((prev) => ({
          ...prev,
          addStockItems: prev.addStockItems.filter(
            (s) => s.tempId !== stockItemId
          )
        }));
      } else {
        setPendingChanges((prev) => ({
          ...prev,
          removeStockItemIds: [...prev.removeStockItemIds, stockItemId]
        }));
      }
    },
    []
  );

  const handleUpdateStockItemQuantity = useCallback(
    (_visitId: string, stockItemId: string, quantity: number) => {
      const normalizedQuantity = Math.max(1, parseNumeric(quantity));

      if (stockItemId.startsWith('temp-')) {
        setPendingChanges((prev) => ({
          ...prev,
          addStockItems: prev.addStockItems.map((s) =>
            s.tempId === stockItemId
              ? { ...s, quantity: normalizedQuantity }
              : s
          )
        }));
      } else {
        setPendingChanges((prev) => {
          const existing = prev.updateStockItems.find(
            (u) => u.id === stockItemId
          );
          if (existing) {
            return {
              ...prev,
              updateStockItems: prev.updateStockItems.map((u) =>
                u.id === stockItemId
                  ? { ...u, quantity: normalizedQuantity }
                  : u
              )
            };
          }

          return {
            ...prev,
            updateStockItems: [
              ...prev.updateStockItems,
              { id: stockItemId, quantity: normalizedQuantity }
            ]
          };
        });
      }
    },
    []
  );

  const hasUnsavedChanges = useMemo(() => {
    return (
      pendingChanges.createVisits.length > 0 ||
      pendingChanges.updateVisits.length > 0 ||
      pendingChanges.deleteVisitIds.length > 0 ||
      pendingChanges.addTreatments.length > 0 ||
      pendingChanges.removeTreatmentIds.length > 0 ||
      pendingChanges.updateTreatments.length > 0 ||
      pendingChanges.addStockItems.length > 0 ||
      pendingChanges.removeStockItemIds.length > 0 ||
      pendingChanges.updateStockItems.length > 0
    );
  }, [pendingChanges]);

  const isSaving = batchSyncMutation.isPending;
  const autoSaveDelayMs =
    pendingChanges.createVisits.length > 0 ? NEW_VISIT_AUTO_SAVE_DELAY_MS : 0;

  useEffect(() => {
    previousVisitsRef.current = visits;
  }, [visits]);

  useEffect(() => {
    previousPriceOverridesRef.current = priceOverrides;
  }, [priceOverrides]);

  useEffect(() => {
    previousToothTreatmentMapRef.current = toothTreatmentMap;
  }, [toothTreatmentMap]);

  const batchSyncMutateAsync = batchSyncMutation.mutateAsync;

  const handleBatchSave = useCallback(() => {
    if (batchSavePromiseRef.current) {
      return batchSavePromiseRef.current;
    }

    const emptyResponse = Promise.resolve({
      patientId,
      changedVisits: [],
      removedVisitIds: [],
      createdVisitIds: [],
      createdVisitIdsByClientTempId: {}
    } satisfies BatchSyncResponse);

    const snapshotPendingChanges = pendingChangesRef.current;
    const initialOperations = buildBatchSyncOperations(
      snapshotPendingChanges,
      tempIdMapRef.current
    );
    if (!initialOperations) {
      return emptyResponse;
    }

    let dentistContext: BatchSyncDentistContext | null = null;
    const visitDentistId = selectedVisit?.dentistId ?? defaultDentistId;
    if (visitDentistId && permissions.dentistId) {
      dentistContext = {
        myDentistId: permissions.dentistId,
        visitDentistId,
        commissionRate: permissions.commissionRate
      };
    }

    const baseRequest = {
      patientId,
      syncInvoices: true as const,
      dentistContext,
      preAppliedPatientPriceDelta:
        removalPreAppliedPatientPriceDeltaRef.current,
      optimisticVisits: visits
    };

    const needsPhasedSave =
      pendingChangesReferencePendingCreates(snapshotPendingChanges) &&
      ((initialOperations.addTreatments?.length ?? 0) > 0 ||
        (initialOperations.addStockItems?.length ?? 0) > 0);

    const savePromise = (async (): Promise<BatchSyncResponse> => {
      let pendingForFollowUp = snapshotPendingChanges;
      let latestResult: BatchSyncResponse | null = null;

      if (needsPhasedSave) {
        const createOnlySnapshot = buildCreateOnlyPendingSnapshot(
          snapshotPendingChanges
        );
        const createOperations = buildBatchSyncOperations(
          createOnlySnapshot,
          tempIdMapRef.current
        );
        if (!createOperations) {
          return await emptyResponse;
        }

        batchSyncOnSuccessModeRef.current = 'create-only';
        savingSnapshotRef.current = createOnlySnapshot;
        syncCompletedRef.current = false;

        const createResult = await batchSyncMutateAsync({
          ...baseRequest,
          operations: createOperations
        });
        latestResult = createResult;

        const createdVisitIdsByTempId = extractCreatedVisitIdsByTempId(
          createOnlySnapshot,
          createResult
        );
        for (const [tempId, realId] of createdVisitIdsByTempId) {
          const renderId = visitRenderIdsRef.current.get(tempId) ?? tempId;
          tempIdMapRef.current.set(tempId, realId);
          visitRenderIdsRef.current.delete(tempId);
          visitRenderIdsRef.current.set(realId, renderId);
        }

        pendingForFollowUp = reconcileSyncedChanges(
          snapshotPendingChanges,
          createOnlySnapshot,
          createdVisitIdsByTempId
        );
      }

      const followUpOperations = buildBatchSyncOperations(
        pendingForFollowUp,
        tempIdMapRef.current
      );
      if (!followUpOperations) {
        return latestResult ?? (await emptyResponse);
      }

      savingSnapshotRef.current = pendingForFollowUp;
      syncCompletedRef.current = false;
      batchSyncOnSuccessModeRef.current = 'full';

      return batchSyncMutateAsync({
        ...baseRequest,
        operations: followUpOperations
      });
    })().finally(() => {
      batchSavePromiseRef.current = null;
      batchSyncOnSuccessModeRef.current = 'full';
    });

    batchSavePromiseRef.current = savePromise;

    return savePromise;
  }, [
    patientId,
    batchSyncMutateAsync,
    selectedVisit?.dentistId,
    defaultDentistId,
    permissions.dentistId,
    permissions.commissionRate,
    visits
  ]);

  const resolveVisitId = useCallback(
    async (visitId: string): Promise<string | null> => {
      if (!visitId.startsWith('temp-')) {
        return visitId;
      }

      const knownRealId = tempIdMapRef.current.get(visitId);
      if (knownRealId) {
        return knownRealId;
      }

      const isPendingCreate = pendingChangesRef.current.createVisits.some(
        (create) => create.tempId === visitId
      );
      const isSavingCreate =
        savingSnapshotRef.current?.createVisits.some(
          (create) => create.tempId === visitId
        ) === true;

      if (!isPendingCreate && !isSavingCreate) {
        return null;
      }

      const resolution = getVisitIdResolution(visitId);

      if (isPendingCreate && !batchSavePromiseRef.current) {
        handleBatchSave().catch(() => undefined);
      }

      return resolution.promise;
    },
    [getVisitIdResolution, handleBatchSave]
  );

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    if (isSaving) return;

    const cooldownRemainingMs =
      batchSaveFailureCooldownUntilRef.current - Date.now();
    const delayMs = Math.max(autoSaveDelayMs, cooldownRemainingMs);

    const timeoutId = window.setTimeout(() => {
      handleBatchSave().catch(() => undefined);
    }, delayMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    autoSaveDelayMs,
    hasUnsavedChanges,
    isSaving,
    handleBatchSave,
    pendingChanges.addTreatments.length,
    pendingChanges.createVisits.length,
    pendingChanges.updateVisits.length,
    selectedVisitId
  ]);

  const handleDiscardChanges = useCallback(() => {
    removalPreAppliedPatientPriceDeltaRef.current = 0;

    setPendingChanges(EMPTY_PENDING);
    setSessionPriceOverridesByVisitId({});
    savingSnapshotRef.current = null;
    syncCompletedRef.current = false;
    tempIdMapRef.current.clear();
    batchSavePromiseRef.current = null;
    batchSaveFailureCooldownUntilRef.current = 0;
    clearPendingVisitIdResolutions();
    const firstServerVisit = serverVisits[0];
    if (firstServerVisit && selectedVisitId?.startsWith('temp-')) {
      setSelectedVisitId(firstServerVisit.id);
    }
  }, [
    clearPendingVisitIdResolutions,
    serverVisits,
    selectedVisitId,
    patientId
  ]);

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
    getVisitRenderId,
    resolveVisitId,
    selectVisit: handleSelectVisit,
    createVisit: handleCreateVisit,
    updateVisit: handleUpdateVisit,
    deleteVisit: handleDeleteVisit,
    isCreatingVisit: false,
    isSelectedVisitLocked,
    selectedVisitInvoiceStatus,
    isVisitLocked: isVisitEditLocked,

    selectedToothNumber,
    selectTooth: handleSelectTooth,
    toothTreatmentMap,

    treatmentsCatalog,
    isTreatmentsCatalogEmpty,
    filteredCatalog,
    catalogSearch,
    setCatalogSearch,
    isCatalogFiltering,

    toothHistory,
    filteredToothHistory,

    priceOverrides,
    priceOverrideDialog,
    setPriceOverride: handleSetPriceOverride,
    openPriceOverrideDialog,
    closePriceOverrideDialog,

    addTreatmentToTooth: handleAddTreatmentToTooth,
    addTreatmentPlacement: handleAddTreatmentPlacement,
    canPlaceTreatmentAtTooth,
    getPlacementToothNumbers,
    removeToothTreatment: handleRemoveToothTreatment,
    updateToothTreatmentPrice: handleUpdateToothTreatmentPrice,

    addStockItem: handleAddStockItem,
    removeStockItem: handleRemoveStockItem,
    updateStockItemQuantity: handleUpdateStockItemQuantity,

    dentistOptions,
    defaultDentistId,
    defaultBranchId,
    branchOptions,
    isDentistsLoading: dentistsSummaryQuery.isPending,
    isBranchesLoading: branchesQuery.isPending,
    setVisitFilters,

    pendingChanges,
    hasUnsavedChanges,
    batchSave: handleBatchSave,
    discardChanges: handleDiscardChanges,
    isSaving,

    isLoading: visitsQuery.isLoading || toothHistoryQuery.isLoading,
    isVisitsLoading: visitsQuery.isLoading
  };
}
