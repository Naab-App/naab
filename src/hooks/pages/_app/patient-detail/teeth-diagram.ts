import { useCallback, useEffect, useMemo, useState } from 'react';

import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import { useSession } from '@/hooks/common/use-session';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';

export interface PriceOverrideState {
  treatmentId: string;
  treatmentName: string;
  originalPrice: number;
  overriddenPrice: number | null;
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

  const visits = useMemo(
    () => visitsQuery.data?.data ?? [],
    [visitsQuery.data]
  );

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

  const treatmentsCatalog = useMemo(() => {
    const items = treatmentsSummaryQuery.data?.data ?? [];
    return items.filter((t: { isActive?: boolean }) => t.isActive !== false);
  }, [treatmentsSummaryQuery.data]);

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

  const createVisitMutation = api.visits.hooks.useCreateVisit();
  const addToothTreatmentMutation = api.visits.hooks.useAddToothTreatment();
  const removeToothTreatmentMutation =
    api.visits.hooks.useRemoveToothTreatment();
  const updateToothTreatmentMutation =
    api.visits.hooks.useUpdateToothTreatment();
  const updateVisitMutation = api.visits.hooks.useUpdateVisit();
  const deleteVisitMutation = api.visits.hooks.useDeleteVisit();
  const syncVisitInvoicesMutation = api.visits.hooks.useSyncVisitInvoices({
    onSuccess: () => {
      toast.success(
        t('teethDiagram.saveSuccess', 'Invoices saved successfully')
      );
    },
    onError: () => {
      toast.error(t('teethDiagram.saveError', 'Failed to save invoices'));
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
    async (treatmentId: string, toothNumber: number) => {
      const priceOverride = priceOverrides.get(treatmentId) ?? null;

      if (selectedVisitId) {
        addToothTreatmentMutation.mutate({
          visitId: selectedVisitId,
          body: { toothNumber, treatmentId, priceOverride },
          patientId
        });
        return;
      }

      const draftVisit = visits.find((v) => v.status === 'draft');
      if (draftVisit) {
        setSelectedVisitId(draftVisit.id);
        addToothTreatmentMutation.mutate({
          visitId: draftVisit.id,
          body: { toothNumber, treatmentId, priceOverride },
          patientId
        });
        return;
      }

      const branchId = defaultBranchId;
      const dentistId = defaultDentistId;
      if (!branchId || !dentistId) return;

      createVisitMutation.mutate(
        {
          patientId,
          dentistId,
          branchId,
          scheduledAt: new Date().toISOString()
        },
        {
          onSuccess: (newVisit) => {
            setSelectedVisitId(newVisit.id);
            addToothTreatmentMutation.mutate({
              visitId: newVisit.id,
              body: { toothNumber, treatmentId, priceOverride },
              patientId
            });
          }
        }
      );
    },
    [
      selectedVisitId,
      visits,
      patientId,
      defaultBranchId,
      defaultDentistId,
      priceOverrides,
      addToothTreatmentMutation,
      createVisitMutation
    ]
  );

  const handleRemoveToothTreatment = useCallback(
    (visitId: string, toothTreatmentId: string) => {
      removeToothTreatmentMutation.mutate({
        visitId,
        toothTreatmentId,
        patientId
      });
    },
    [removeToothTreatmentMutation, patientId]
  );

  const handleUpdateToothTreatmentPrice = useCallback(
    (visitId: string, toothTreatmentId: string, newPrice: number | null) => {
      updateToothTreatmentMutation.mutate({
        visitId,
        toothTreatmentId,
        body: { priceOverride: newPrice },
        patientId
      });
    },
    [updateToothTreatmentMutation, patientId]
  );

  const handleUpdateVisit = useCallback(
    (
      visitId: string,
      body: Parameters<typeof updateVisitMutation.mutate>[0]['body']
    ) => {
      updateVisitMutation.mutate({ visitId, body, patientId });
    },
    [updateVisitMutation, patientId]
  );

  const handleDeleteVisit = useCallback(
    (visitId: string) => {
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
      deleteVisitMutation.mutate({ visitId, patientId });
    },
    [deleteVisitMutation, patientId, selectedVisitId, visits]
  );

  const handleCreateVisit = useCallback(() => {
    const branchId = defaultBranchId;
    const dentistId = defaultDentistId;
    if (!branchId || !dentistId) return;

    createVisitMutation.mutate(
      {
        patientId,
        dentistId,
        branchId,
        scheduledAt: new Date().toISOString()
      },
      {
        onSuccess: (newVisit) => {
          setSelectedVisitId(newVisit.id);
        }
      }
    );
  }, [patientId, defaultBranchId, defaultDentistId, createVisitMutation]);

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

  const handleSyncInvoices = useCallback(() => {
    return syncVisitInvoicesMutation.mutateAsync({ patientId });
  }, [patientId, syncVisitInvoicesMutation]);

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
    isCreatingVisit: createVisitMutation.isPending,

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

    dentistOptions,
    branchOptions,

    syncInvoices: handleSyncInvoices,
    isSyncingInvoices: syncVisitInvoicesMutation.isPending,

    isLoading: visitsQuery.isLoading || toothHistoryQuery.isLoading
  };
}
