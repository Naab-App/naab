import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import type {
  AddToothTreatmentRequest,
  BatchSyncOperations,
  CreateVisitRequest,
  InvoiceStatus,
  UpdateVisitRequest,
  VisitListFilters,
  VisitResponse,
  VisitStockItemResponse
} from '@/api/visits/types';
import { keepPreviousData } from '@tanstack/react-query';
import { useSession } from '@/hooks/common/use-session';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { parseNumeric } from '@/utils/common/currency';

const LOCKED_INVOICE_STATUSES: InvoiceStatus[] = ['paid', 'partial'];

export function isVisitEditLocked(visit: VisitResponse | null): boolean {
  if (!visit) return false;
  if (!visit.invoiceStatus) return false;

  return LOCKED_INVOICE_STATUSES.includes(visit.invoiceStatus);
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

function resolveTreatmentCatalogItem(
  treatmentsCatalog: TreatmentCatalogItem[],
  treatmentId: string
): TreatmentCatalogItem | undefined {
  return treatmentsCatalog.find(
    (catalogItem) => catalogItem.id === treatmentId
  );
}

function createPendingToothTreatment(options: {
  pendingTreatment: PendingTreatmentAdd;
  visitId: string;
  treatmentsCatalog: TreatmentCatalogItem[];
  nowIso: string;
}): VisitToothTreatment {
  const treatment = resolveTreatmentCatalogItem(
    options.treatmentsCatalog,
    options.pendingTreatment.body.treatmentId
  );

  const catalogPrice = parseNumeric(treatment?.price);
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
    treatmentName: treatment?.name ?? 'Unknown',
    treatmentColor: treatment?.color ?? '#888888',
    treatmentCode: treatment?.code ?? null,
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

function getVisitTreatmentOverridePrice(
  visit: Pick<VisitResponse, 'treatmentPriceOverrides'> | null | undefined,
  treatmentId: string
): number | null {
  if (!visit) return null;

  const overrides = normalizeVisitPriceOverrides(visit.treatmentPriceOverrides);
  if (!Object.prototype.hasOwnProperty.call(overrides, treatmentId)) {
    return null;
  }

  return overrides[treatmentId] ?? null;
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
  const syncedAddStockIds = new Set(
    synced.addStockItems.map((s) => s.tempId)
  );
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
  const patientId = patientDetail.patientId;

  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(
    patientDetail.initialVisitId ?? null
  );
  const [selectedToothNumber, setSelectedToothNumber] = useState<number | null>(
    null
  );
  const [catalogSearch, setCatalogSearch] = useState('');
  const [priceOverrideDialog, setPriceOverrideDialog] =
    useState<PriceOverrideState | null>(null);

  const [pendingChanges, setPendingChanges] =
    useState<PendingChanges>(EMPTY_PENDING);
  const [visitFilters, setVisitFilters] = useState<VisitListFilters>({});
  const tempIdMapRef = useRef<Map<string, string>>(new Map());
  const savingSnapshotRef = useRef<PendingChanges | null>(null);
  const syncCompletedRef = useRef(false);

  const sessionQuery = useSession();
  const currentUserId = sessionQuery.data?.user?.id;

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
      ...visitFilters
    },
    {
      placeholderData: keepPreviousData
    }
  );
  const toothHistoryQuery = api.visits.hooks.useGetToothHistory(patientId);
  const treatmentsSummaryQuery = api.treatments.hooks.useGetTreatmentsSummary();

  const serverVisits = useMemo(
    () => visitsQuery.data?.data ?? [],
    [visitsQuery.data]
  );

  const treatmentsCatalog = useMemo<TreatmentCatalogItem[]>(() => {
    const items = treatmentsSummaryQuery.data?.data ?? [];

    return items.filter((treatment) => treatment.isActive !== false);
  }, [treatmentsSummaryQuery.data]);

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
            .map((tt) => `${tt.treatmentId}:${tt.toothNumber}`)
        );

        const pendingTreatments = effectiveChanges.addTreatments
          .filter((t) => t.visitId === visit.id)
          .filter(
            (t) =>
              !serverTreatmentKeys.has(
                `${t.body.treatmentId}:${t.body.toothNumber}`
              )
          )
          .map((pendingTreatment) =>
            createPendingToothTreatment({
              pendingTreatment,
              visitId: visit.id,
              treatmentsCatalog,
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

        const mergedTreatments = [
          ...visit.toothTreatments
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
            }),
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
      const pendingTreatments = effectiveChanges.addTreatments
        .filter((t) => t.visitId === pv.tempId)
        .map((pendingTreatment) =>
          createPendingToothTreatment({
            pendingTreatment,
            visitId: pv.tempId,
            treatmentsCatalog,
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
  }, [serverVisits, pendingChanges, treatmentsCatalog, dentistOptions]);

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
  const priceOverrides = useMemo(
    () =>
      new Map(
        Object.entries(
          normalizeVisitPriceOverrides(selectedVisit?.treatmentPriceOverrides)
        )
      ),
    [selectedVisit]
  );

  const toothHistory = useMemo(
    () => toothHistoryQuery.data?.data ?? [],
    [toothHistoryQuery.data]
  );

  const filteredCatalog = useMemo(() => {
    if (!catalogSearch.trim()) return treatmentsCatalog;
    const search = catalogSearch.toLowerCase();

    return treatmentsCatalog.filter(
      (t: { name: string; code?: string | null }) =>
        t.name.toLowerCase().includes(search) ||
        t.code?.toLowerCase().includes(search)
    );
  }, [treatmentsCatalog, catalogSearch]);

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
      for (const v of visits) {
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

      if (selectedVisitId?.startsWith('temp-')) {
        const realId = tempIdMapRef.current.get(selectedVisitId);
        if (realId) {
          setSelectedVisitId(realId);
        }
      }

      syncCompletedRef.current = true;

      queueMicrotask(() => {
        setPendingChanges((prev) =>
          subtractSyncedChanges(prev, snapshot)
        );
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
      const tempId = generateTempId();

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

      if (targetVisit && isVisitEditLocked(targetVisit)) {
        return;
      }

      const priceOverride = getVisitTreatmentOverridePrice(
        targetVisit,
        treatmentId
      );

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
                scheduledAt: new Date().toISOString()
              }
            }
          ],
          addTreatments: [
            ...prev.addTreatments,
            {
              tempId,
              visitId: newVisitTempId,
              body: { toothNumber, treatmentId, priceOverride }
            }
          ]
        }));
        setSelectedVisitId(newVisitTempId);

        return;
      }

      setPendingChanges((prev) => ({
        ...prev,
        addTreatments: [
          ...prev.addTreatments,
          {
            tempId,
            visitId: targetVisitId,
            body: { toothNumber, treatmentId, priceOverride }
          }
        ]
      }));
    },
    [selectedVisitId, visits, patientId, defaultBranchId, defaultDentistId]
  );

  const handleRemoveToothTreatment = useCallback(
    (visitId: string, toothTreatmentId: string) => {
      const targetVisit = visits.find((v) => v.id === visitId);
      if (targetVisit && isVisitEditLocked(targetVisit)) {
        return;
      }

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
    [visits]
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

  const handleUpdateVisit = useCallback(
    (visitId: string, body: Partial<UpdateVisitRequest>) => {
      const targetVisit = visits.find((v) => v.id === visitId);
      if (targetVisit && isVisitEditLocked(targetVisit)) {
        return;
      }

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
    [visits]
  );

  const handleDeleteVisit = useCallback(
    (visitId: string) => {
      const targetVisit = visits.find((v) => v.id === visitId);
      if (targetVisit && isVisitEditLocked(targetVisit)) {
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
    },
    [selectedVisitId, visits]
  );

  const handleCreateVisit = useCallback(() => {
    const branchId = defaultBranchId;
    const dentistId = defaultDentistId;
    if (!branchId || !dentistId) return;

    const tempId = generateTempId();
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
            scheduledAt: new Date().toISOString()
          }
        }
      ]
    }));
    setSelectedVisitId(tempId);
  }, [patientId, defaultBranchId, defaultDentistId]);

  const handleSetPriceOverride = useCallback(
    (treatmentId: string, price: number | null) => {
      if (!selectedVisit) {
        setPriceOverrideDialog(null);

        return;
      }

      const nextOverrides = {
        ...normalizeVisitPriceOverrides(selectedVisit.treatmentPriceOverrides)
      };
      if (price === null) {
        delete nextOverrides[treatmentId];
      } else {
        nextOverrides[treatmentId] = Math.max(0, parseNumeric(price));
      }

      handleUpdateVisit(selectedVisit.id, {
        treatmentPriceOverrides: nextOverrides
      });
      setPriceOverrideDialog(null);
    },
    [selectedVisit, handleUpdateVisit]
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
      const targetVisit = visits.find((v) => v.id === visitId);
      if (targetVisit && isVisitEditLocked(targetVisit)) {
        return;
      }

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
    [visits]
  );

  const handleRemoveStockItem = useCallback(
    (visitId: string, stockItemId: string) => {
      const targetVisit = visits.find((v) => v.id === visitId);
      if (targetVisit && isVisitEditLocked(targetVisit)) {
        return;
      }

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
    [visits]
  );

  const handleUpdateStockItemQuantity = useCallback(
    (visitId: string, stockItemId: string, quantity: number) => {
      const targetVisit = visits.find((v) => v.id === visitId);
      if (targetVisit && isVisitEditLocked(targetVisit)) {
        return;
      }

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
    [visits]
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

    const operations: BatchSyncOperations = {
      createVisits: pendingChanges.createVisits.map((cv) => cv.data),
      updateVisits: pendingChanges.updateVisits.map((uv) => ({
        visitId: uv.visitId,
        body: uv.data as UpdateVisitRequest
      })),
      deleteVisitIds: pendingChanges.deleteVisitIds,
      addTreatments: pendingChanges.addTreatments.map((t) => ({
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

    return batchSyncMutateAsync({
      patientId,
      operations,
      syncInvoices: true
    });
  }, [pendingChanges, patientId, batchSyncMutateAsync]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    if (isSaving) return;

    handleBatchSave().catch(() => null);
  }, [hasUnsavedChanges, isSaving, handleBatchSave]);

  const handleDiscardChanges = useCallback(() => {
    setPendingChanges(EMPTY_PENDING);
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
