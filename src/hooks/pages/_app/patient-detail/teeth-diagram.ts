import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import type {
  AddToothTreatmentRequest,
  BatchSyncOperations,
  CreateVisitRequest,
  InvoiceStatus,
  UpdateVisitRequest,
  VisitResponse,
  VisitStockItemResponse
} from '@/api/visits/types';
import { useSession } from '@/hooks/common/use-session';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';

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

export type TeethDiagramHook = ReturnType<typeof useTeethDiagram>;

export function useTeethDiagram(patientDetail: PatientDetailHook) {
  const patientId = patientDetail.patientId;
  const { t } = useTranslation();

  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(
    patientDetail.initialVisitId ?? null
  );
  const [selectedToothNumber, setSelectedToothNumber] = useState<number | null>(
    null
  );
  const [catalogSearch, setCatalogSearch] = useState('');
  const [priceOverrides, setPriceOverrides] = useState<Map<string, number>>(
    new Map()
  );
  const [priceOverrideDialog, setPriceOverrideDialog] =
    useState<PriceOverrideState | null>(null);

  const [pendingChanges, setPendingChanges] =
    useState<PendingChanges>(EMPTY_PENDING);
  const tempIdMapRef = useRef<Map<string, string>>(new Map());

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

  const visitsQuery = api.visits.hooks.useGetVisits({ patientId });
  const toothHistoryQuery = api.visits.hooks.useGetToothHistory(patientId);
  const treatmentsSummaryQuery = api.treatments.hooks.useGetTreatmentsSummary();

  const serverVisits = useMemo(
    () => visitsQuery.data?.data ?? [],
    [visitsQuery.data]
  );

  const treatmentsCatalog = useMemo(() => {
    const items = treatmentsSummaryQuery.data?.data ?? [];
    return items.filter((t: { isActive?: boolean }) => t.isActive !== false);
  }, [treatmentsSummaryQuery.data]);

  const visits = useMemo((): VisitResponse[] => {
    const deletedIds = new Set(pendingChanges.deleteVisitIds);
    const removedTreatmentIds = new Set(pendingChanges.removeTreatmentIds);
    const removedStockItemIds = new Set(pendingChanges.removeStockItemIds);

    const treatmentUpdatesMap = new Map(
      pendingChanges.updateTreatments.map((u) => [u.toothTreatmentId, u])
    );
    const stockItemUpdatesMap = new Map(
      pendingChanges.updateStockItems.map((u) => [u.id, u])
    );
    const visitUpdatesMap = new Map(
      pendingChanges.updateVisits.map((u) => [u.visitId, u])
    );

    const mergedVisits = serverVisits
      .filter((v) => !deletedIds.has(v.id))
      .map((visit) => {
        const visitUpdate = visitUpdatesMap.get(visit.id);
        const pendingTreatments = pendingChanges.addTreatments
          .filter((t) => t.visitId === visit.id)
          .map((t) => {
            const treatment = treatmentsCatalog.find(
              (tc: { id: string }) => tc.id === t.body.treatmentId
            ) as
              | {
                  id: string;
                  name: string;
                  color: string;
                  price: number;
                  code?: string | null;
                }
              | undefined;
            return {
              id: t.tempId,
              visitId: visit.id,
              toothNumber: t.body.toothNumber,
              treatmentId: t.body.treatmentId,
              treatmentName: treatment?.name ?? 'Unknown',
              treatmentColor: treatment?.color ?? '#888888',
              treatmentCode: treatment?.code ?? null,
              catalogPrice: treatment?.price ?? 0,
              priceOverride: t.body.priceOverride ?? null,
              effectivePrice: t.body.priceOverride ?? treatment?.price ?? 0,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
          });

        const pendingStockItems = pendingChanges.addStockItems
          .filter((s) => s.visitId === visit.id)
          .map(
            (s): VisitStockItemResponse => ({
              id: s.tempId,
              visitId: visit.id,
              stockItemId: s.stockItemId,
              stockItemName: s.stockItemName,
              stockItemImageUrl: s.stockItemImageUrl,
              quantity: s.quantity,
              unitPrice: s.unitPrice,
              totalPrice: s.quantity * s.unitPrice,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            })
          );

        const mergedTreatments = [
          ...visit.toothTreatments
            .filter((tt) => !removedTreatmentIds.has(tt.id))
            .map((tt) => {
              const update = treatmentUpdatesMap.get(tt.id);
              if (update) {
                const newPrice = update.priceOverride ?? tt.catalogPrice;
                return {
                  ...tt,
                  priceOverride: update.priceOverride,
                  effectivePrice: newPrice
                };
              }
              return tt;
            }),
          ...pendingTreatments
        ];

        const mergedStockItems = [
          ...(visit.stockItems ?? [])
            .filter((si) => !removedStockItemIds.has(si.id))
            .map((si) => {
              const update = stockItemUpdatesMap.get(si.id);
              if (update) {
                return {
                  ...si,
                  quantity: update.quantity,
                  totalPrice: update.quantity * si.unitPrice
                };
              }
              return si;
            }),
          ...pendingStockItems
        ];

        const treatmentsTotal = mergedTreatments.reduce(
          (sum, tt) => sum + tt.effectivePrice,
          0
        );
        const stockItemsTotal = mergedStockItems.reduce(
          (sum, si) => sum + si.totalPrice,
          0
        );

        return {
          ...visit,
          ...(visitUpdate?.data ?? {}),
          toothTreatments: mergedTreatments,
          stockItems: mergedStockItems,
          totalPrice: treatmentsTotal + stockItemsTotal
        };
      });

    const newVisits = pendingChanges.createVisits.map((pv) => {
      const pendingTreatments = pendingChanges.addTreatments
        .filter((t) => t.visitId === pv.tempId)
        .map((t) => {
          const treatment = treatmentsCatalog.find(
            (tc: { id: string }) => tc.id === t.body.treatmentId
          ) as
            | {
                id: string;
                name: string;
                color: string;
                price: number;
                code?: string | null;
              }
            | undefined;
          return {
            id: t.tempId,
            visitId: pv.tempId,
            toothNumber: t.body.toothNumber,
            treatmentId: t.body.treatmentId,
            treatmentName: treatment?.name ?? 'Unknown',
            treatmentColor: treatment?.color ?? '#888888',
            treatmentCode: treatment?.code ?? null,
            catalogPrice: treatment?.price ?? 0,
            priceOverride: t.body.priceOverride ?? null,
            effectivePrice: t.body.priceOverride ?? treatment?.price ?? 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
        });

      const pendingStockItems = pendingChanges.addStockItems
        .filter((s) => s.visitId === pv.tempId)
        .map(
          (s): VisitStockItemResponse => ({
            id: s.tempId,
            visitId: pv.tempId,
            stockItemId: s.stockItemId,
            stockItemName: s.stockItemName,
            stockItemImageUrl: s.stockItemImageUrl,
            quantity: s.quantity,
            unitPrice: s.unitPrice,
            totalPrice: s.quantity * s.unitPrice,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          })
        );

      const treatmentsTotal = pendingTreatments.reduce(
        (sum, tt) => sum + tt.effectivePrice,
        0
      );
      const stockItemsTotal = pendingStockItems.reduce(
        (sum, si) => sum + si.totalPrice,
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
        status: 'draft' as const,
        scheduledAt: pv.data.scheduledAt ?? null,
        completedAt: null,
        totalPrice: treatmentsTotal + stockItemsTotal,
        dentistName: dentist?.user.name ?? null,
        toothTreatments: pendingTreatments,
        stockItems: pendingStockItems,
        invoiceId: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
    });

    return [...mergedVisits, ...newVisits] as VisitResponse[];
  }, [serverVisits, pendingChanges, treatmentsCatalog, dentistOptions]);

  useEffect(() => {
    if (visits.length > 0 && !selectedVisitId) {
      const sortedVisits = [...visits].sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return dateA - dateB;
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
      const createdVisitIds = data.createdVisitIds ?? [];
      pendingChanges.createVisits.forEach((pv, index) => {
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

      setPendingChanges(EMPTY_PENDING);
      tempIdMapRef.current.clear();
      toast.success(
        t('teethDiagram.saveSuccess', 'Changes saved successfully')
      );
    },
    onError: () => {
      toast.error(t('teethDiagram.saveError', 'Failed to save changes'));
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
      const priceOverride = priceOverrides.get(treatmentId) ?? null;
      const tempId = generateTempId();

      let targetVisitId = selectedVisitId;

      if (!targetVisitId) {
        const draftVisit = visits.find((v) => v.status === 'draft');
        if (draftVisit) {
          targetVisitId = draftVisit.id;
          setSelectedVisitId(draftVisit.id);
        }
      }

      if (targetVisitId) {
        const targetVisit = visits.find((v) => v.id === targetVisitId);
        if (targetVisit && isVisitEditLocked(targetVisit)) {
          return;
        }
      }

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
    [
      selectedVisitId,
      visits,
      patientId,
      defaultBranchId,
      defaultDentistId,
      priceOverrides
    ]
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
          const dateA = new Date(a.createdAt).getTime();
          const dateB = new Date(b.createdAt).getTime();
          return dateA - dateB;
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
            scheduledAt: new Date().toISOString()
          }
        }
      ]
    }));
    setSelectedVisitId(tempId);
  }, [patientId, defaultBranchId, defaultDentistId]);

  const handleSetPriceOverride = useCallback(
    (treatmentId: string, price: number | null) => {
      setPriceOverrides((prev) => {
        const next = new Map(prev);
        if (price === null) {
          next.delete(treatmentId);
        } else {
          next.set(treatmentId, price);
        }
        return next;
      });
      setPriceOverrideDialog(null);
    },
    []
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
            quantity,
            unitPrice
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

      if (stockItemId.startsWith('temp-')) {
        setPendingChanges((prev) => ({
          ...prev,
          addStockItems: prev.addStockItems.map((s) =>
            s.tempId === stockItemId ? { ...s, quantity } : s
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
                u.id === stockItemId ? { ...u, quantity } : u
              )
            };
          }
          return {
            ...prev,
            updateStockItems: [
              ...prev.updateStockItems,
              { id: stockItemId, quantity }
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

  const handleBatchSave = useCallback(() => {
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

    return batchSyncMutation.mutateAsync({
      patientId,
      operations,
      syncInvoices: true
    });
  }, [pendingChanges, patientId, batchSyncMutation]);

  const handleDiscardChanges = useCallback(() => {
    setPendingChanges(EMPTY_PENDING);
    const firstServerVisit = serverVisits[0];
    if (firstServerVisit && selectedVisitId?.startsWith('temp-')) {
      setSelectedVisitId(firstServerVisit.id);
    }
  }, [serverVisits, selectedVisitId]);

  const isSelectedVisitLocked = useMemo(
    () => isVisitEditLocked(selectedVisit),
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
    branchOptions,

    pendingChanges,
    hasUnsavedChanges,
    batchSave: handleBatchSave,
    discardChanges: handleDiscardChanges,
    isSaving: batchSyncMutation.isPending,

    isLoading: visitsQuery.isLoading || toothHistoryQuery.isLoading
  };
}
