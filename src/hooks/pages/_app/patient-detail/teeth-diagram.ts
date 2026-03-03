import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import type { BatchSyncDentistContext } from '@/api/visits/cache-utils';
import type {
  AddToothTreatmentRequest,
  BatchSyncOperations,
  CreateVisitRequest,
  UpdateVisitRequest,
  VisitListFilters,
  VisitResponse,
  VisitStockItemResponse
} from '@/api/visits/types';
import { keepPreviousData } from '@tanstack/react-query';
import { addMinutes } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { useDebounce } from '@/hooks/common/use-debounce';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useSession } from '@/hooks/common/use-session';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { parseNumeric } from '@/utils/common/currency';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';
import { findAvailableVisitSlot } from '@/utils/common/visit-slot';

export function isVisitEditLocked(_visit: VisitResponse | null): boolean {
  return false;
}

export interface PriceOverrideState {
  treatmentId: string;
  treatmentName: string;
  originalPrice: number;
  overriddenPrice: number | null;
}

export interface PendingVisitCreate {
  tempId: string;
  data: CreateVisitRequest;
}

export interface PendingVisitUpdate {
  visitId: string;
  data: Partial<UpdateVisitRequest>;
}

export interface PendingTreatmentAdd {
  tempId: string;
  visitId: string;
  body: AddToothTreatmentRequest;
  treatmentSnapshot?: {
    name: string;
    color: string;
    code?: string | null;
    price: string;
  };
}

export interface PendingTreatmentUpdate {
  toothTreatmentId: string;
  priceOverride: number | null;
}

export interface PendingStockItemAdd {
  tempId: string;
  visitId: string;
  stockItemId: string;
  stockItemName: string;
  stockItemImageUrl?: string | null;
  quantity: number;
  unitPrice: number;
}

export interface PendingStockItemUpdate {
  id: string;
  quantity: number;
}

export interface PendingChanges {
  createVisits: PendingVisitCreate[];
  updateVisits: PendingVisitUpdate[];
  deleteVisitIds: string[];
  addTreatments: PendingTreatmentAdd[];
  removeTreatmentIds: string[];
  updateTreatments: PendingTreatmentUpdate[];
  addStockItems: PendingStockItemAdd[];
  removeStockItemIds: string[];
  updateStockItems: PendingStockItemUpdate[];
}

const EMPTY_PENDING: PendingChanges = {
  createVisits: [],
  updateVisits: [],
  deleteVisitIds: [],
  addTreatments: [],
  removeTreatmentIds: [],
  updateTreatments: [],
  addStockItems: [],
  removeStockItemIds: [],
  updateStockItems: []
};

const DEFAULT_VISIT_DURATION_MINUTES = 30;

function generateTempId(): string {
  return `temp-${crypto.randomUUID()}`;
}

interface TreatmentCatalogItem {
  id: string;
  name: string;
  color: string;
  price: string;
  code?: string | null;
}

type VisitToothTreatment = VisitResponse['toothTreatments'][number];

function getToothTreatmentAssignmentKey(
  toothNumber: number,
  treatmentId: string
): string {
  return `${toothNumber}:${treatmentId}`;
}

function parseIsoTimestamp(value?: string | null): number {
  if (!value) return 0;

  const parsed = new Date(value).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

function compareToothTreatmentAssignmentOrder(
  a: Pick<VisitToothTreatment, 'createdAt' | 'updatedAt'>,
  b: Pick<VisitToothTreatment, 'createdAt' | 'updatedAt'>
): number {
  const createdDiff =
    parseIsoTimestamp(a.createdAt) - parseIsoTimestamp(b.createdAt);
  if (createdDiff !== 0) return createdDiff;

  return parseIsoTimestamp(a.updatedAt) - parseIsoTimestamp(b.updatedAt);
}

function sortToothTreatmentsByAssignmentOrder(
  treatments: VisitToothTreatment[]
): VisitToothTreatment[] {
  return [...treatments].sort(compareToothTreatmentAssignmentOrder);
}

function createPendingToothTreatment(options: {
  pendingTreatment: PendingTreatmentAdd;
  visitId: string;
  treatmentsCatalogMap: Map<string, TreatmentCatalogItem>;
  nowIso: string;
}): VisitToothTreatment {
  const snapshot = options.pendingTreatment.treatmentSnapshot;
  const treatment = options.treatmentsCatalogMap.get(
    options.pendingTreatment.body.treatmentId
  );

  const catalogPrice = parseNumeric(snapshot?.price ?? treatment?.price);
  const priceOverride = options.pendingTreatment.body.priceOverride;
  const effectivePrice =
    priceOverride === null || priceOverride === undefined
      ? catalogPrice
      : parseNumeric(priceOverride);

  return {
    id: options.pendingTreatment.tempId,
    visitId: options.visitId,
    toothNumber: options.pendingTreatment.body.toothNumber,
    treatmentId: options.pendingTreatment.body.treatmentId,
    treatmentName: snapshot?.name ?? treatment?.name ?? 'Unknown',
    treatmentColor: snapshot?.color ?? treatment?.color ?? '#888888',
    treatmentCode: snapshot?.code ?? treatment?.code ?? null,
    catalogPrice,
    priceOverride: priceOverride ?? null,
    effectivePrice,
    createdAt: options.nowIso,
    updatedAt: options.nowIso
  };
}

function createPendingStockItem(
  pendingStockItem: PendingStockItemAdd,
  visitId: string,
  nowIso: string
): VisitStockItemResponse {
  const quantity = parseNumeric(pendingStockItem.quantity);
  const unitPrice = parseNumeric(pendingStockItem.unitPrice);

  return {
    id: pendingStockItem.tempId,
    visitId,
    stockItemId: pendingStockItem.stockItemId,
    stockItemName: pendingStockItem.stockItemName,
    stockItemImageUrl: pendingStockItem.stockItemImageUrl,
    quantity,
    unitPrice,
    totalPrice: quantity * unitPrice,
    createdAt: nowIso,
    updatedAt: nowIso
  };
}

function getVisitSortTimestamp(
  visit: Pick<VisitResponse, 'scheduledAt' | 'createdAt'>
): number {
  const source = visit.scheduledAt ?? visit.createdAt;
  const parsed = new Date(source).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeVisitPriceOverrides(
  overrides?: Record<string, number> | null
): Record<string, number> {
  if (!overrides) return {};

  return Object.entries(overrides).reduce(
    (acc, [treatmentId, price]) => {
      const normalizedPrice = parseNumeric(price);
      if (Number.isFinite(normalizedPrice) && normalizedPrice >= 0) {
        acc[treatmentId] = normalizedPrice;
      }

      return acc;
    },
    {} as Record<string, number>
  );
}

function parseDateOrNull(value?: string | null): Date | null {
  if (!value) return null;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

function resolveVisitDateRange(options: {
  scheduledAt?: string | null;
  endTime?: string | null;
}): { start: Date; end: Date } | null {
  const start = parseDateOrNull(options.scheduledAt);
  if (!start) {
    return null;
  }

  const parsedEnd = parseDateOrNull(options.endTime);
  if (parsedEnd && parsedEnd.getTime() > start.getTime()) {
    return { start, end: parsedEnd };
  }

  return {
    start,
    end: addMinutes(start, DEFAULT_VISIT_DURATION_MINUTES)
  };
}

function subtractSyncedChanges(
  current: PendingChanges,
  synced: PendingChanges
): PendingChanges {
  const syncedCreateIds = new Set(synced.createVisits.map((v) => v.tempId));
  const syncedDeleteIds = new Set(synced.deleteVisitIds);
  const syncedUpdateVisitIds = new Set(
    synced.updateVisits.map((u) => u.visitId)
  );
  const syncedAddTreatmentIds = new Set(
    synced.addTreatments.map((t) => t.tempId)
  );
  const syncedRemoveTreatmentIds = new Set(synced.removeTreatmentIds);
  const syncedUpdateTreatmentIds = new Set(
    synced.updateTreatments.map((u) => u.toothTreatmentId)
  );
  const syncedAddStockIds = new Set(synced.addStockItems.map((s) => s.tempId));
  const syncedRemoveStockIds = new Set(synced.removeStockItemIds);
  const syncedUpdateStockIds = new Set(
    synced.updateStockItems.map((u) => u.id)
  );

  return {
    createVisits: current.createVisits.filter(
      (v) => !syncedCreateIds.has(v.tempId)
    ),
    updateVisits: current.updateVisits.filter(
      (u) => !syncedUpdateVisitIds.has(u.visitId)
    ),
    deleteVisitIds: current.deleteVisitIds.filter(
      (id) => !syncedDeleteIds.has(id)
    ),
    addTreatments: current.addTreatments.filter(
      (t) => !syncedAddTreatmentIds.has(t.tempId)
    ),
    removeTreatmentIds: current.removeTreatmentIds.filter(
      (id) => !syncedRemoveTreatmentIds.has(id)
    ),
    updateTreatments: current.updateTreatments.filter(
      (u) => !syncedUpdateTreatmentIds.has(u.toothTreatmentId)
    ),
    addStockItems: current.addStockItems.filter(
      (s) => !syncedAddStockIds.has(s.tempId)
    ),
    removeStockItemIds: current.removeStockItemIds.filter(
      (id) => !syncedRemoveStockIds.has(id)
    ),
    updateStockItems: current.updateStockItems.filter(
      (u) => !syncedUpdateStockIds.has(u.id)
    )
  };
}

export type TeethDiagramHook = ReturnType<typeof useTeethDiagram>;

export function useTeethDiagram(patientDetail: PatientDetailHook) {
  const { t } = useTranslation();
  const patientId = patientDetail.patientId;

  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(
    patientDetail.initialVisitId ?? null
  );
  const [selectedToothNumber, setSelectedToothNumber] = useState<number | null>(
    null
  );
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
  const savingSnapshotRef = useRef<PendingChanges | null>(null);
  const syncCompletedRef = useRef(false);
  const visitUpdateRequestVersionRef = useRef<Map<string, number>>(new Map());

  const sessionQuery = useSession();
  const permissions = usePermissions();
  const currentUserId = sessionQuery.data?.user?.id;
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);

  const dentistsSummaryQuery = api.dentists.hooks.useGetDentistsSummary({
    page: 1,
    limit: 100
  });
  const branchesQuery = api.branches.hooks.useGetBranches({
    limit: 100,
    isActive: true
  });

  const dentistOptions = useMemo(
    () => dentistsSummaryQuery.data?.data ?? [],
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

  const defaultBranchId = useMemo(
    () => branchOptions[0]?.id ?? null,
    [branchOptions]
  );

  const visitsQuery = api.visits.hooks.useGetVisits(
    {
      patientId,
      limit: 500,
      ...visitFilters
    },
    {
      placeholderData: keepPreviousData
    }
  );
  const allVisitsQuery = api.visits.hooks.useGetVisits(
    { patientId, limit: 500 },
    { placeholderData: keepPreviousData }
  );
  const allPatientVisits = useMemo(
    () => allVisitsQuery.data?.data ?? [],
    [allVisitsQuery.data]
  );
  const toothHistoryQuery = api.visits.hooks.useGetToothHistory(patientId);
  const treatmentsSummaryQuery = api.treatments.hooks.useGetTreatmentsSummary(
    {
      isActive: 'true',
      search: debouncedCatalogSearch.trim() || undefined
    },
    {
      placeholderData: keepPreviousData
    }
  );

  const serverVisits = useMemo(
    () => visitsQuery.data?.data ?? [],
    [visitsQuery.data]
  );

  const treatmentsCatalog = useMemo<TreatmentCatalogItem[]>(() => {
    return treatmentsSummaryQuery.data?.data ?? [];
  }, [treatmentsSummaryQuery.data]);

  const treatmentsCatalogMap = useMemo(
    () => new Map(treatmentsCatalog.map((t) => [t.id, t])),
    [treatmentsCatalog]
  );

  const visits = useMemo((): VisitResponse[] => {
    const effectiveChanges =
      syncCompletedRef.current && savingSnapshotRef.current
        ? subtractSyncedChanges(pendingChanges, savingSnapshotRef.current)
        : pendingChanges;

    const deletedIds = new Set(effectiveChanges.deleteVisitIds);
    const removedTreatmentIds = new Set(effectiveChanges.removeTreatmentIds);
    const removedStockItemIds = new Set(effectiveChanges.removeStockItemIds);

    const treatmentUpdatesMap = new Map(
      effectiveChanges.updateTreatments.map((u) => [u.toothTreatmentId, u])
    );
    const stockItemUpdatesMap = new Map(
      effectiveChanges.updateStockItems.map((u) => [u.id, u])
    );
    const visitUpdatesMap = new Map(
      effectiveChanges.updateVisits.map((u) => [u.visitId, u])
    );

    const mergedVisits = serverVisits
      .filter((v) => !deletedIds.has(v.id))
      .map((visit) => {
        const visitUpdate = visitUpdatesMap.get(visit.id);
        const nowIso = new Date().toISOString();

        const serverTreatmentKeys = new Set(
          visit.toothTreatments
            .filter((tt) => !removedTreatmentIds.has(tt.id))
            .map((tt) =>
              getToothTreatmentAssignmentKey(tt.toothNumber, tt.treatmentId)
            )
        );

        const seenPendingTreatmentKeys = new Set<string>();
        const pendingTreatments = effectiveChanges.addTreatments
          .filter((t) => t.visitId === visit.id)
          .filter((t) => {
            const key = getToothTreatmentAssignmentKey(
              t.body.toothNumber,
              t.body.treatmentId
            );

            if (
              serverTreatmentKeys.has(key) ||
              seenPendingTreatmentKeys.has(key)
            ) {
              return false;
            }

            seenPendingTreatmentKeys.add(key);

            return true;
          })
          .map((pendingTreatment) =>
            createPendingToothTreatment({
              pendingTreatment,
              visitId: visit.id,
              treatmentsCatalogMap,
              nowIso
            })
          );

        const serverStockItemKeys = new Set(
          (visit.stockItems ?? [])
            .filter((si) => !removedStockItemIds.has(si.id))
            .map((si) => si.stockItemId)
        );

        const pendingStockItems = effectiveChanges.addStockItems
          .filter((s) => s.visitId === visit.id)
          .filter((s) => !serverStockItemKeys.has(s.stockItemId))
          .map((pendingStockItem) =>
            createPendingStockItem(pendingStockItem, visit.id, nowIso)
          );

        const mergedServerTreatments = sortToothTreatmentsByAssignmentOrder(
          visit.toothTreatments
            .filter((tt) => !removedTreatmentIds.has(tt.id))
            .map((tt) => {
              const catalogPrice = parseNumeric(tt.catalogPrice);
              const priceOverride =
                tt.priceOverride === null || tt.priceOverride === undefined
                  ? null
                  : parseNumeric(tt.priceOverride);
              const update = treatmentUpdatesMap.get(tt.id);
              if (update) {
                const newPrice =
                  update.priceOverride === null ||
                  update.priceOverride === undefined
                    ? catalogPrice
                    : parseNumeric(update.priceOverride);

                return {
                  ...tt,
                  catalogPrice,
                  priceOverride: update.priceOverride,
                  effectivePrice: newPrice
                };
              }

              return {
                ...tt,
                catalogPrice,
                priceOverride,
                effectivePrice: parseNumeric(tt.effectivePrice)
              };
            })
        );

        const mergedTreatments = [
          ...mergedServerTreatments,
          ...pendingTreatments
        ];

        const mergedStockItems = [
          ...(visit.stockItems ?? [])
            .filter((si) => !removedStockItemIds.has(si.id))
            .map((si) => {
              const unitPrice = parseNumeric(si.unitPrice);
              const update = stockItemUpdatesMap.get(si.id);
              if (update) {
                const quantity = parseNumeric(update.quantity);

                return {
                  ...si,
                  quantity,
                  unitPrice,
                  totalPrice: quantity * unitPrice
                };
              }

              return {
                ...si,
                quantity: parseNumeric(si.quantity),
                unitPrice,
                totalPrice: parseNumeric(si.totalPrice)
              };
            }),
          ...pendingStockItems
        ];

        const treatmentsTotal = mergedTreatments.reduce(
          (sum, tt) => sum + parseNumeric(tt.effectivePrice),
          0
        );
        const stockItemsTotal = mergedStockItems.reduce(
          (sum, si) => sum + parseNumeric(si.totalPrice),
          0
        );
        const mergedTreatmentPriceOverrides = {
          ...normalizeVisitPriceOverrides(visit.treatmentPriceOverrides),
          ...normalizeVisitPriceOverrides(
            visitUpdate?.data.treatmentPriceOverrides
          )
        };

        return {
          ...visit,
          ...(visitUpdate?.data ?? {}),
          treatmentPriceOverrides: mergedTreatmentPriceOverrides,
          toothTreatments: mergedTreatments,
          stockItems: mergedStockItems,
          totalPrice: treatmentsTotal + stockItemsTotal
        };
      });

    const newVisits = effectiveChanges.createVisits.map((pv) => {
      const nowIso = new Date().toISOString();
      const seenPendingTreatmentKeys = new Set<string>();
      const pendingTreatments = effectiveChanges.addTreatments
        .filter((t) => t.visitId === pv.tempId)
        .filter((t) => {
          const key = getToothTreatmentAssignmentKey(
            t.body.toothNumber,
            t.body.treatmentId
          );

          if (seenPendingTreatmentKeys.has(key)) {
            return false;
          }

          seenPendingTreatmentKeys.add(key);

          return true;
        })
        .map((pendingTreatment) =>
          createPendingToothTreatment({
            pendingTreatment,
            visitId: pv.tempId,
            treatmentsCatalogMap,
            nowIso
          })
        );

      const pendingStockItems = effectiveChanges.addStockItems
        .filter((s) => s.visitId === pv.tempId)
        .map((pendingStockItem) =>
          createPendingStockItem(pendingStockItem, pv.tempId, nowIso)
        );

      const treatmentsTotal = pendingTreatments.reduce(
        (sum, tt) => sum + parseNumeric(tt.effectivePrice),
        0
      );
      const stockItemsTotal = pendingStockItems.reduce(
        (sum, si) => sum + parseNumeric(si.totalPrice),
        0
      );

      const dentist = dentistOptions.find((d) => d.id === pv.data.dentistId);

      return {
        id: pv.tempId,
        patientId: pv.data.patientId,
        dentistId: pv.data.dentistId,
        branchId: pv.data.branchId,
        organizationId: '',
        title: pv.data.title ?? null,
        notes: pv.data.notes ?? null,
        treatmentPriceOverrides: normalizeVisitPriceOverrides(
          pv.data.treatmentPriceOverrides
        ),
        status: pv.data.scheduledAt
          ? ('scheduled' as const)
          : ('draft' as const),
        scheduledAt: pv.data.scheduledAt ?? null,
        endTime: pv.data.endTime ?? null,
        completedAt: null,
        totalPrice: treatmentsTotal + stockItemsTotal,
        dentistName: dentist?.user.name ?? null,
        toothTreatments: pendingTreatments,
        stockItems: pendingStockItems,
        invoiceId: null,
        createdAt: nowIso,
        updatedAt: nowIso
      };
    });

    return [...mergedVisits, ...newVisits] as VisitResponse[];
  }, [serverVisits, pendingChanges, treatmentsCatalogMap, dentistOptions]);

  useEffect(() => {
    if (visits.length > 0 && !selectedVisitId) {
      const sortedVisits = [...visits].sort((a, b) => {
        return getVisitSortTimestamp(a) - getVisitSortTimestamp(b);
      });
      const firstVisit = sortedVisits[0];
      if (firstVisit) {
        setSelectedVisitId(firstVisit.id);
      }
    }
  }, [visits, selectedVisitId]);

  const selectedVisit = useMemo(
    () => visits.find((v) => v.id === selectedVisitId) ?? null,
    [visits, selectedVisitId]
  );
  const priceOverrides = useMemo(() => {
    if (!selectedVisit) {
      return new Map<string, number>();
    }

    return new Map(
      Object.entries(sessionPriceOverridesByVisitId[selectedVisit.id] ?? {})
    );
  }, [selectedVisit, sessionPriceOverridesByVisitId]);

  const toothHistory = useMemo(
    () => toothHistoryQuery.data?.data ?? [],
    [toothHistoryQuery.data]
  );

  const filteredCatalog = treatmentsCatalog;

  const isCatalogFiltering =
    catalogSearch !== debouncedCatalogSearch ||
    treatmentsSummaryQuery.isFetching;

  const filteredToothHistory = useMemo(() => {
    if (!selectedToothNumber) return toothHistory;

    return toothHistory.filter((h) => h.toothNumber === selectedToothNumber);
  }, [toothHistory, selectedToothNumber]);

  const toothTreatmentMap = useMemo(() => {
    const map: Record<number, { color: string; treatmentIds: string[] }> = {};

    if (selectedVisit) {
      for (const tt of selectedVisit.toothTreatments) {
        if (!map[tt.toothNumber]) {
          map[tt.toothNumber] = { color: tt.treatmentColor, treatmentIds: [] };
        }
        map[tt.toothNumber].treatmentIds.push(tt.treatmentId);
        map[tt.toothNumber].color = tt.treatmentColor;
      }
    } else {
      const sortedVisits = [...visits].sort((a, b) => {
        return getVisitSortTimestamp(a) - getVisitSortTimestamp(b);
      });

      for (const v of sortedVisits) {
        for (const tt of v.toothTreatments) {
          if (!map[tt.toothNumber]) {
            map[tt.toothNumber] = {
              color: tt.treatmentColor,
              treatmentIds: []
            };
          }
          map[tt.toothNumber].treatmentIds.push(tt.treatmentId);
          map[tt.toothNumber].color = tt.treatmentColor;
        }
      }
    }

    return map;
  }, [selectedVisit, visits]);

  const batchSyncMutation = api.visits.hooks.useBatchSyncVisits({
    onSuccess: (data) => {
      const snapshot = savingSnapshotRef.current;
      if (!snapshot) {
        setPendingChanges(EMPTY_PENDING);
        tempIdMapRef.current.clear();

        return;
      }

      const createdVisitIds = data.createdVisitIds ?? [];
      snapshot.createVisits.forEach((pv, index) => {
        const realId = createdVisitIds[index];
        if (realId) {
          tempIdMapRef.current.set(pv.tempId, realId);
        }
      });
      setSessionPriceOverridesByVisitId((prev) => {
        let next: Record<string, Record<string, number>> | null = null;

        snapshot.createVisits.forEach((pv, index) => {
          const realId = createdVisitIds[index];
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

      syncCompletedRef.current = true;

      queueMicrotask(() => {
        setPendingChanges((prev) => subtractSyncedChanges(prev, snapshot));
        savingSnapshotRef.current = null;
        syncCompletedRef.current = false;
        tempIdMapRef.current.clear();
      });
    },
    onError: () => {
      savingSnapshotRef.current = null;
      syncCompletedRef.current = false;
    }
  });

  const handleSelectVisit = useCallback((visitId: string | null) => {
    setSelectedVisitId(visitId);
    setSelectedToothNumber(null);
  }, []);

  const handleSelectTooth = useCallback((toothNumber: number) => {
    setSelectedToothNumber((prev) =>
      prev === toothNumber ? null : toothNumber
    );
  }, []);

  const handleAddTreatmentToTooth = useCallback(
    (treatmentId: string, toothNumber: number) => {
      if (treatmentId.startsWith('optimistic-treatment-')) {
        return;
      }

      const tempId = generateTempId();
      const treatment = treatmentsCatalogMap.get(treatmentId);
      const treatmentSnapshot = treatment
        ? {
            name: treatment.name,
            color: treatment.color,
            code: treatment.code ?? null,
            price: treatment.price
          }
        : undefined;

      let targetVisitId = selectedVisitId;
      let targetVisit: VisitResponse | null =
        visits.find((v) => v.id === targetVisitId) ?? null;

      if (!targetVisitId) {
        const draftVisit = visits.find((v) => v.status === 'draft');
        if (draftVisit) {
          targetVisitId = draftVisit.id;
          targetVisit = draftVisit;
          setSelectedVisitId(draftVisit.id);
        }
      }

      const priceOverride = targetVisitId
        ? (sessionPriceOverridesByVisitId[targetVisitId]?.[treatmentId] ?? null)
        : null;

      if (!targetVisitId) {
        const branchId = defaultBranchId;
        const dentistId = defaultDentistId;
        if (!branchId || !dentistId) return;

        const newVisitTempId = generateTempId();
        setPendingChanges((prev) => ({
          ...prev,
          createVisits: [
            ...prev.createVisits,
            {
              tempId: newVisitTempId,
              data: {
                patientId,
                dentistId,
                branchId,
                treatmentPriceOverrides: {},
                scheduledAt: useVisits ? new Date().toISOString() : null
              }
            }
          ],
          addTreatments: [
            ...prev.addTreatments,
            {
              tempId,
              visitId: newVisitTempId,
              body: { toothNumber, treatmentId, priceOverride },
              treatmentSnapshot
            }
          ]
        }));
        setSelectedVisitId(newVisitTempId);

        return;
      }

      const hasExistingAssignment = targetVisit?.toothTreatments.some(
        (tt) => tt.toothNumber === toothNumber && tt.treatmentId === treatmentId
      );
      if (hasExistingAssignment) {
        return;
      }

      setPendingChanges((prev) => {
        const hasPendingDuplicate = prev.addTreatments.some(
          (t) =>
            t.visitId === targetVisitId &&
            t.body.toothNumber === toothNumber &&
            t.body.treatmentId === treatmentId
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
              visitId: targetVisitId,
              body: { toothNumber, treatmentId, priceOverride },
              treatmentSnapshot
            }
          ]
        };
      });
    },
    [
      selectedVisitId,
      visits,
      patientId,
      defaultBranchId,
      defaultDentistId,
      treatmentsCatalogMap,
      sessionPriceOverridesByVisitId,
      useVisits
    ]
  );

  const handleRemoveToothTreatment = useCallback(
    (_visitId: string, toothTreatmentId: string) => {
      if (toothTreatmentId.startsWith('temp-')) {
        setPendingChanges((prev) => ({
          ...prev,
          addTreatments: prev.addTreatments.filter(
            (t) => t.tempId !== toothTreatmentId
          )
        }));
      } else {
        setPendingChanges((prev) => ({
          ...prev,
          removeTreatmentIds: [...prev.removeTreatmentIds, toothTreatmentId]
        }));
      }
    },
    []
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
              ? { ...cv, data: { ...cv.data, ...body } }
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

  const checkVisitCollision = useCallback(
    async (options: {
      visitId: string;
      dentistId: string;
      scheduledAt: string;
      endTime?: string | null;
    }): Promise<boolean> => {
      const candidateRange = resolveVisitDateRange({
        scheduledAt: options.scheduledAt,
        endTime: options.endTime
      });
      if (!candidateRange) {
        return false;
      }

      const queryStart = new Date(candidateRange.start);
      queryStart.setHours(0, 0, 0, 0);
      const queryEnd = new Date(candidateRange.end);
      queryEnd.setHours(0, 0, 0, 0);
      queryEnd.setDate(queryEnd.getDate() + 1);

      const schedule = await api.dentists.functions.getDentistSchedule(
        options.dentistId,
        {
          startDate: queryStart.toISOString(),
          endDate: queryEnd.toISOString()
        }
      );

      return (schedule.slots ?? []).some((slot) => {
        if (slot.visitId === options.visitId) {
          return false;
        }

        const slotRange = resolveVisitDateRange({
          scheduledAt: slot.scheduledAt ?? null,
          endTime: slot.endTime ?? null
        });
        if (!slotRange) {
          return false;
        }

        return (
          candidateRange.start.getTime() < slotRange.end.getTime() &&
          slotRange.start.getTime() < candidateRange.end.getTime()
        );
      });
    },
    []
  );

  const handleUpdateVisit = useCallback(
    (visitId: string, body: Partial<UpdateVisitRequest>) => {
      const currentVisit = visits.find((visit) => visit.id === visitId) ?? null;
      const currentDentistId = currentVisit?.dentistId ?? null;
      const currentScheduledAt = currentVisit?.scheduledAt ?? null;
      const currentEndTime = currentVisit?.endTime ?? null;

      const nextDentistId = body.dentistId ?? currentDentistId;
      const nextScheduledAt =
        body.scheduledAt !== undefined ? body.scheduledAt : currentScheduledAt;
      const nextEndTime =
        body.endTime !== undefined ? body.endTime : currentEndTime;

      const dentistChanged =
        body.dentistId !== undefined && body.dentistId !== currentDentistId;
      const scheduleChanged =
        body.scheduledAt !== undefined &&
        body.scheduledAt !== currentScheduledAt;
      const endTimeChanged =
        body.endTime !== undefined && body.endTime !== currentEndTime;

      const shouldCheckCollision =
        (dentistChanged || scheduleChanged || endTimeChanged) &&
        !!nextDentistId &&
        !!nextScheduledAt;

      if (!shouldCheckCollision || !nextDentistId || !nextScheduledAt) {
        applyVisitUpdate(visitId, body);

        return;
      }

      const requestVersion =
        (visitUpdateRequestVersionRef.current.get(visitId) ?? 0) + 1;
      visitUpdateRequestVersionRef.current.set(visitId, requestVersion);

      void (async () => {
        try {
          const hasCollision = await checkVisitCollision({
            visitId,
            dentistId: nextDentistId,
            scheduledAt: nextScheduledAt,
            endTime: nextEndTime
          });
          if (
            visitUpdateRequestVersionRef.current.get(visitId) !== requestVersion
          ) {
            return;
          }
          if (hasCollision) {
            toast.error(t('bigCalendar.conflicts.timeSlotConflict'));

            return;
          }

          applyVisitUpdate(visitId, body);
        } catch (error) {
          if (
            visitUpdateRequestVersionRef.current.get(visitId) !== requestVersion
          ) {
            return;
          }
          toast.error(getApiErrorMessage(error));
        }
      })();
    },
    [applyVisitUpdate, checkVisitCollision, t, visits]
  );

  const handleDeleteVisit = useCallback(
    (visitId: string) => {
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
        setPendingChanges((prev) => ({
          ...prev,
          createVisits: prev.createVisits.filter((cv) => cv.tempId !== visitId),
          addTreatments: prev.addTreatments.filter(
            (t) => t.visitId !== visitId
          ),
          addStockItems: prev.addStockItems.filter((s) => s.visitId !== visitId)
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
    [selectedVisitId, visits]
  );

  const handleCreateVisit = useCallback(() => {
    const branchId = defaultBranchId;
    const dentistId = defaultDentistId;
    if (!branchId || !dentistId) return;

    const tempId = generateTempId();

    let scheduledAt: string | null = null;
    let endTime: string | null = null;

    if (useVisits) {
      const pendingVisitsAsSlots = pendingChanges.createVisits
        .filter((cv) => cv.data.scheduledAt && cv.data.endTime)
        .map((cv) => ({
          scheduledAt: cv.data.scheduledAt ?? null,
          endTime: cv.data.endTime ?? null,
          status: 'draft' as const
        }));
      const allVisitsForCollision = [
        ...allPatientVisits.map((v) => ({
          scheduledAt: v.scheduledAt ?? null,
          endTime: v.endTime ?? null,
          status: v.status
        })),
        ...pendingVisitsAsSlots
      ];
      const slot = findAvailableVisitSlot(allVisitsForCollision);
      scheduledAt = slot.scheduledAt;
      endTime = slot.endTime;
    }

    setPendingChanges((prev) => ({
      ...prev,
      createVisits: [
        ...prev.createVisits,
        {
          tempId,
          data: {
            patientId,
            dentistId,
            branchId,
            treatmentPriceOverrides: {},
            scheduledAt,
            endTime
          }
        }
      ]
    }));
    setSelectedVisitId(tempId);

    return { scheduledAt, endTime };
  }, [
    patientId,
    defaultBranchId,
    defaultDentistId,
    useVisits,
    allPatientVisits,
    pendingChanges.createVisits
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
      quantity: number,
      unitPrice: number
    ) => {
      const tempId = generateTempId();
      const normalizedQuantity = Math.max(1, parseNumeric(quantity));
      const normalizedUnitPrice = Math.max(0, parseNumeric(unitPrice));
      setPendingChanges((prev) => ({
        ...prev,
        addStockItems: [
          ...prev.addStockItems,
          {
            tempId,
            visitId,
            stockItemId,
            stockItemName,
            stockItemImageUrl,
            quantity: normalizedQuantity,
            unitPrice: normalizedUnitPrice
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

  const batchSyncMutateAsync = batchSyncMutation.mutateAsync;

  const handleBatchSave = useCallback(() => {
    savingSnapshotRef.current = pendingChanges;
    syncCompletedRef.current = false;

    const seenSyncTreatmentKeys = new Set<string>();
    const addTreatmentsForSync = pendingChanges.addTreatments.filter((t) => {
      const key = `${t.visitId}:${getToothTreatmentAssignmentKey(
        t.body.toothNumber,
        t.body.treatmentId
      )}`;

      if (seenSyncTreatmentKeys.has(key)) {
        return false;
      }

      seenSyncTreatmentKeys.add(key);

      return true;
    });

    const operations: BatchSyncOperations = {
      createVisits: pendingChanges.createVisits.map((cv) => cv.data),
      updateVisits: pendingChanges.updateVisits.map((uv) => ({
        visitId: uv.visitId,
        body: uv.data as UpdateVisitRequest
      })),
      deleteVisitIds: pendingChanges.deleteVisitIds,
      addTreatments: addTreatmentsForSync.map((t) => ({
        visitId: t.visitId.startsWith('temp-')
          ? `__temp_${pendingChanges.createVisits.findIndex((cv) => cv.tempId === t.visitId)}__`
          : t.visitId,
        body: t.body
      })),
      removeTreatmentIds: pendingChanges.removeTreatmentIds,
      updateTreatments: pendingChanges.updateTreatments,
      addStockItems: pendingChanges.addStockItems.map((s) => ({
        visitId: s.visitId.startsWith('temp-')
          ? `__temp_${pendingChanges.createVisits.findIndex((cv) => cv.tempId === s.visitId)}__`
          : s.visitId,
        stockItemId: s.stockItemId,
        quantity: s.quantity
      })),
      removeStockItemIds: pendingChanges.removeStockItemIds,
      updateStockItems: pendingChanges.updateStockItems
    };

    let dentistContext: BatchSyncDentistContext | null = null;
    const visitDentistId = selectedVisit?.dentistId ?? defaultDentistId;
    if (visitDentistId && permissions.dentistId) {
      dentistContext = {
        myDentistId: permissions.dentistId,
        visitDentistId,
        commissionRate: permissions.commissionRate
      };
    }

    // #region agent log
    fetch('http://127.0.0.1:7318/ingest/2ffa0043-8385-4c24-af3a-ecacc3fa03e1', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Debug-Session-Id': '9a37d6'
      },
      body: JSON.stringify({
        sessionId: '9a37d6',
        runId: 'investigation-1',
        hypothesisId: 'H1',
        location:
          'hooks/pages/_app/patient-detail/teeth-diagram.ts:handleBatchSave',
        message: 'batch sync operations prepared',
        data: {
          pending: {
            createVisits: pendingChanges.createVisits.length,
            updateVisits: pendingChanges.updateVisits.length,
            addTreatments: pendingChanges.addTreatments.length,
            removeTreatmentIds: pendingChanges.removeTreatmentIds.length,
            updateTreatments: pendingChanges.updateTreatments.length,
            addStockItems: pendingChanges.addStockItems.length,
            removeStockItemIds: pendingChanges.removeStockItemIds.length
          },
          operations: {
            addTreatments: operations.addTreatments?.length ?? 0,
            removeTreatmentIds: operations.removeTreatmentIds?.length ?? 0,
            removeTreatmentIdsSample: (
              operations.removeTreatmentIds ?? []
            ).slice(0, 10),
            updateTreatments: operations.updateTreatments?.length ?? 0
          },
          selectedVisitId,
          visitDentistId
        },
        timestamp: Date.now()
      })
    }).catch(() => {});
    // #endregion

    return batchSyncMutateAsync({
      patientId,
      operations,
      syncInvoices: true,
      dentistContext
    });
  }, [
    pendingChanges,
    patientId,
    batchSyncMutateAsync,
    selectedVisitId,
    selectedVisit?.dentistId,
    defaultDentistId,
    permissions.dentistId,
    permissions.commissionRate
  ]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    if (isSaving) return;

    handleBatchSave().catch(() => null);
  }, [hasUnsavedChanges, isSaving, handleBatchSave]);

  const handleDiscardChanges = useCallback(() => {
    setPendingChanges(EMPTY_PENDING);
    setSessionPriceOverridesByVisitId({});
    savingSnapshotRef.current = null;
    syncCompletedRef.current = false;
    tempIdMapRef.current.clear();
    const firstServerVisit = serverVisits[0];
    if (firstServerVisit && selectedVisitId?.startsWith('temp-')) {
      setSelectedVisitId(firstServerVisit.id);
    }
  }, [serverVisits, selectedVisitId]);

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
    removeToothTreatment: handleRemoveToothTreatment,
    updateToothTreatmentPrice: handleUpdateToothTreatmentPrice,

    addStockItem: handleAddStockItem,
    removeStockItem: handleRemoveStockItem,
    updateStockItemQuantity: handleUpdateStockItemQuantity,

    dentistOptions,
    defaultDentistId,
    branchOptions,
    setVisitFilters,

    pendingChanges,
    hasUnsavedChanges,
    batchSave: handleBatchSave,
    discardChanges: handleDiscardChanges,
    isSaving,

    isLoading: visitsQuery.isLoading || toothHistoryQuery.isLoading,
    isFetching: visitsQuery.isFetching
  };
}
