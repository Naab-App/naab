import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { api } from '@/api';
import type { InvoiceListItem } from '@/api/invoices/types';
import type { TreatmentPlanListItem } from '@/api/treatment-plans/types';
import type { VisitListFilters, VisitResponse } from '@/api/visits/types';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';
import { usePermissions } from '@/hooks/common/use-permissions';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useDialogsStore } from '@/stores/dialogs/store';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { parseNumeric } from '@/utils/common/currency';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

export type VisitFilter = 'mine' | 'unpaid' | 'paid' | 'partial';

export type SidebarListItem =
  | {
      type: 'visit';
      visit: VisitResponse;
    }
  | {
      type: 'treatment-plan';
      plan: TreatmentPlanListItem;
      renderId: string;
      shouldAnimateEntrance: boolean;
      entranceShellMinHeightPx?: number;
      visits: VisitResponse[];
      totalPrice: number;
      invoiceId: string | null;
      invoiceStatus: string | null;
      invoicePaidAmount: number;
    };

export type SidebarVisitsHook = ReturnType<typeof useSidebarVisits>;

interface UseSidebarVisitsOptions {
  diagram: TeethDiagramHook;
  patientDetail: PatientDetailHook;
  onFiltersChange: (filters: VisitListFilters) => void;
}

interface OptimisticTreatmentPlanEntry {
  plan: TreatmentPlanListItem;
  baseVisitId: string;
  renderId: string;
}

export interface PendingDeleteTreatmentPlan {
  planId: string;
  title: string;
  invoicePaidAmount: number;
  visitIds: string[];
}

const TREATMENT_PLAN_TRANSFER_DURATION_MS = 20000;

function getVisitSortTimestamp(visit: VisitResponse): number {
  const source = visit.scheduledAt ?? visit.createdAt;
  const parsed = new Date(source).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

function buildFiltersFromSet(
  activeFilters: Set<VisitFilter>,
  defaultDentistId: string | null
): VisitListFilters {
  const filters: VisitListFilters = {};

  if (activeFilters.has('mine') && defaultDentistId) {
    filters.dentistId = defaultDentistId;
  }

  if (activeFilters.has('unpaid')) {
    filters.unpaidOnly = true;
  } else if (activeFilters.has('paid')) {
    filters.invoiceStatus = 'paid';
  } else if (activeFilters.has('partial')) {
    filters.invoiceStatus = 'partial';
  }

  return filters;
}

function isVisitVisibleUnderFilters(
  _scheduledAt: string | null,
  activeFilters: Set<VisitFilter>,
  currentDentistId: string | null,
  visitDentistId: string | null
): boolean {
  if (activeFilters.size === 0) return true;

  if (activeFilters.has('mine') && currentDentistId) {
    if (visitDentistId !== currentDentistId) return false;
  }

  if (
    activeFilters.has('unpaid') ||
    activeFilters.has('paid') ||
    activeFilters.has('partial')
  ) {
    return false;
  }

  return true;
}

function createFallbackTreatmentPlan(
  planId: string,
  firstVisit: VisitResponse,
  title: string
): TreatmentPlanListItem {
  return {
    id: planId,
    patientId: firstVisit.patientId,
    organizationId: firstVisit.organizationId,
    title,
    invoice: null,
    visits: [],
    createdAt: firstVisit.createdAt,
    updatedAt: firstVisit.updatedAt
  };
}

function replaceTreatmentPlanId(
  ids: Set<string>,
  currentId: string,
  nextId: string
): Set<string> {
  if (!ids.has(currentId)) {
    return ids;
  }

  const next = new Set(ids);
  next.delete(currentId);
  next.add(nextId);

  return next;
}

function getSidebarListItemTimestamp(item: SidebarListItem): number {
  if (item.type === 'visit') {
    return getVisitSortTimestamp(item.visit);
  }

  const firstVisit = item.visits[0];

  return firstVisit ? getVisitSortTimestamp(firstVisit) : 0;
}

export function useSidebarVisits(options: UseSidebarVisitsOptions) {
  const { t, i18n } = useTranslation();
  const { diagram, patientDetail, onFiltersChange } = options;
  const queryClient = useQueryClient();
  const openDialog = useDialogsStore((state) => state.open);
  const { isMobile, isBelow } = useBreakpoint();
  const direction = useDirection();
  const useDrawerMode = isBelow('xl');
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);
  const { hasAnyPermission, hasPermission } = usePermissions();
  const canCreateVisit = hasAnyPermission([
    PERMISSIONS.MY_VISITS_CREATE,
    PERMISSIONS.OTHER_VISITS_CREATE
  ]);
  const canCreateTreatmentPlan = hasPermission(
    PERMISSIONS.TREATMENT_PLANS_CREATE
  );
  const canCreateTreatmentPlanFromVisit =
    canCreateVisit && canCreateTreatmentPlan;
  const canDeleteVisit = hasAnyPermission([
    PERMISSIONS.MY_VISITS_DELETE,
    PERMISSIONS.OTHER_VISITS_DELETE
  ]);
  const canDeleteTreatmentPlan = hasPermission(
    PERMISSIONS.TREATMENT_PLANS_DELETE
  );
  const canPayInvoice = hasPermission(PERMISSIONS.PAYMENTS_CREATE);
  const visitRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const visitEntranceTimeoutIdsRef = useRef<Map<string, number>>(new Map());
  const visitEntranceBaselineRef = useRef(false);
  const knownVisitIdsForEntranceRef = useRef<Set<string>>(new Set());
  const creatingTreatmentPlanVisitIdsRef = useRef<Set<string>>(new Set());
  const treatmentPlanEntranceTimeoutIdsRef = useRef<Map<string, number>>(
    new Map()
  );
  const treatmentPlanRenderIdByPlanIdRef = useRef<Map<string, string>>(
    new Map()
  );
  const previousSelectedVisitIdRef = useRef<string | null>(null);
  const previousSelectedTreatmentPlanIdRef = useRef<string | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState<Set<VisitFilter>>(
    new Set()
  );
  const [isFilterChanging, setIsFilterChanging] = useState(false);
  const [collapsedTreatmentPlanIds, setCollapsedTreatmentPlanIds] = useState<
    Set<string>
  >(new Set());
  const [creatingTreatmentPlanVisitIds, setCreatingTreatmentPlanVisitIds] =
    useState<Set<string>>(new Set());
  const [optimisticTreatmentPlans, setOptimisticTreatmentPlans] = useState<
    OptimisticTreatmentPlanEntry[]
  >([]);
  const [pendingDeleteVisit, setPendingDeleteVisit] =
    useState<VisitResponse | null>(null);
  const [pendingDeleteTreatmentPlan, setPendingDeleteTreatmentPlan] =
    useState<PendingDeleteTreatmentPlan | null>(null);
  const [visitEntranceIds, setVisitEntranceIds] = useState<Set<string>>(
    () => new Set()
  );
  const [enteringTreatmentPlanRenderIds, setEnteringTreatmentPlanRenderIds] =
    useState<Set<string>>(() => new Set());
  const [
    treatmentPlanEntranceShellHeights,
    setTreatmentPlanEntranceShellHeights
  ] = useState<Map<string, number>>(() => new Map());
  const clearTreatmentPlanEntrance = useCallback((renderId: string) => {
    const timeoutId = treatmentPlanEntranceTimeoutIdsRef.current.get(renderId);

    if (timeoutId) {
      window.clearTimeout(timeoutId);
      treatmentPlanEntranceTimeoutIdsRef.current.delete(renderId);
    }

    setEnteringTreatmentPlanRenderIds((prev) => {
      if (!prev.has(renderId)) {
        return prev;
      }

      const next = new Set(prev);
      next.delete(renderId);

      return next;
    });

    setTreatmentPlanEntranceShellHeights((prev) => {
      if (!prev.has(renderId)) {
        return prev;
      }

      const next = new Map(prev);
      next.delete(renderId);

      return next;
    });
  }, []);
  const registerTreatmentPlanEntrance = useCallback(
    (planId: string, renderId: string) => {
      treatmentPlanRenderIdByPlanIdRef.current.set(planId, renderId);

      const existingTimeoutId =
        treatmentPlanEntranceTimeoutIdsRef.current.get(renderId);

      if (existingTimeoutId) {
        window.clearTimeout(existingTimeoutId);
      }

      setEnteringTreatmentPlanRenderIds((prev) => {
        if (prev.has(renderId)) {
          return prev;
        }

        const next = new Set(prev);
        next.add(renderId);

        return next;
      });

      const timeoutId = window.setTimeout(() => {
        treatmentPlanEntranceTimeoutIdsRef.current.delete(renderId);
        setEnteringTreatmentPlanRenderIds((prev) => {
          if (!prev.has(renderId)) {
            return prev;
          }

          const next = new Set(prev);
          next.delete(renderId);

          return next;
        });
        setTreatmentPlanEntranceShellHeights((prev) => {
          if (!prev.has(renderId)) {
            return prev;
          }

          const next = new Map(prev);
          next.delete(renderId);

          return next;
        });
      }, TREATMENT_PLAN_TRANSFER_DURATION_MS);

      treatmentPlanEntranceTimeoutIdsRef.current.set(renderId, timeoutId);
    },
    []
  );
  const treatmentPlansQuery = api.treatmentPlans.hooks.useGetTreatmentPlans(
    patientDetail.patientId
      ? {
          patientId: patientDetail.patientId,
          limit: 100,
          sortBy: 'createdAt',
          sortOrder: 'asc'
        }
      : undefined,
    {
      enabled: Boolean(patientDetail.patientId)
    }
  );
  const createTreatmentPlanMutation =
    api.treatmentPlans.hooks.useCreateTreatmentPlan();
  const deleteTreatmentPlanMutation =
    api.treatmentPlans.hooks.useDeleteTreatmentPlan({
      onSuccess: () => {
        toast.success(t('teethDiagram.deleteTreatmentPlanDialog.success'));
        if (patientDetail.patientId) {
          void queryClient.invalidateQueries({
            queryKey: api.patients.keys.detail(patientDetail.patientId)
          });
          void queryClient.invalidateQueries({
            queryKey: api.visits.keys.toothHistoryByPatient(
              patientDetail.patientId
            )
          });
        }
        void queryClient.invalidateQueries({ queryKey: api.visits.keys.all });
        void queryClient.invalidateQueries({ queryKey: api.invoices.keys.all });
      },
      onError: (error) => {
        toast.error(getApiErrorMessage(error));
      }
    });

  useEffect(() => {
    if (!diagram.isFetching && isFilterChanging) {
      setIsFilterChanging(false);
    }
  }, [diagram.isFetching, isFilterChanging]);

  useEffect(() => {
    return () => {
      for (const id of visitEntranceTimeoutIdsRef.current.values()) {
        window.clearTimeout(id);
      }

      visitEntranceTimeoutIdsRef.current.clear();
    };
  }, []);

  const registerVisitEntrance = useCallback((visitId: string) => {
    knownVisitIdsForEntranceRef.current.add(visitId);

    setVisitEntranceIds((prev) => {
      if (prev.has(visitId)) {
        return prev;
      }

      const next = new Set(prev);
      next.add(visitId);

      return next;
    });

    const priorTimeout = visitEntranceTimeoutIdsRef.current.get(visitId);
    if (priorTimeout !== undefined) {
      window.clearTimeout(priorTimeout);
    }

    const timeoutId = window.setTimeout(() => {
      visitEntranceTimeoutIdsRef.current.delete(visitId);
      setVisitEntranceIds((prev) => {
        if (!prev.has(visitId)) {
          return prev;
        }

        const next = new Set(prev);
        next.delete(visitId);

        return next;
      });
    }, 650);

    visitEntranceTimeoutIdsRef.current.set(visitId, timeoutId);
  }, []);

  const toggleFilter = useCallback(
    (filter: VisitFilter) => {
      setIsFilterChanging(true);
      setActiveFilters((prev) => {
        if (prev.has(filter)) {
          const next = new Set<VisitFilter>();
          onFiltersChange(buildFiltersFromSet(next, diagram.defaultDentistId));

          return next;
        }

        const next = new Set<VisitFilter>([filter]);
        onFiltersChange(buildFiltersFromSet(next, diagram.defaultDentistId));

        return next;
      });
    },
    [diagram.defaultDentistId, onFiltersChange]
  );

  const handleGoToCalendar = useCallback(() => {
    patientDetail.setActiveTab('visit-history');
  }, [patientDetail]);

  const handleGoToPatientInformation = useCallback(() => {
    patientDetail.setActiveTab('patient-information');
  }, [patientDetail]);

  const prefetchInvoiceById = useCallback(
    (invoiceId?: string | null, invoiceStatus?: string | null) => {
      if (
        !invoiceId ||
        invoiceStatus === 'paid' ||
        invoiceStatus === 'cancelled'
      ) {
        return;
      }

      void queryClient.prefetchQuery(
        api.invoices.queryOptions.detail(invoiceId)
      );
    },
    [queryClient]
  );

  const handlePayInvoiceById = useCallback(
    async (invoiceId?: string | null, invoiceStatus?: string | null) => {
      if (!canPayInvoice) return;
      if (!invoiceId) return;
      if (invoiceStatus === 'paid' || invoiceStatus === 'cancelled') {
        return;
      }

      try {
        const invoice = await queryClient.fetchQuery({
          queryKey: api.invoices.keys.detail(invoiceId),
          queryFn: () => api.invoices.functions.getInvoice(invoiceId),
          staleTime: 0
        });
        flushSync(() => {
          openDialog('payment', {
            invoice: invoice as InvoiceListItem,
            source: 'sales',
            visitDetails: null
          });
        });
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      }
    },
    [canPayInvoice, openDialog, queryClient]
  );

  const prefetchInvoice = useCallback(
    (visit: VisitResponse) => {
      if (visit.id.startsWith('temp-')) {
        return;
      }

      prefetchInvoiceById(visit.invoiceId, visit.invoiceStatus);
    },
    [prefetchInvoiceById]
  );

  const handlePayInvoice = useCallback(
    async (visit: VisitResponse) => {
      if (visit.id.startsWith('temp-')) {
        return;
      }

      await handlePayInvoiceById(visit.invoiceId, visit.invoiceStatus);
    },
    [handlePayInvoiceById]
  );

  const clearAllFilters = useCallback(() => {
    setIsFilterChanging(true);
    setActiveFilters(() => {
      const next = new Set<VisitFilter>();
      onFiltersChange(buildFiltersFromSet(next, diagram.defaultDentistId));

      return next;
    });
  }, [diagram.defaultDentistId, onFiltersChange]);

  const showHiddenVisitToast = useCallback(() => {
    toast.info(t('teethDiagram.visitCreatedHidden'), {
      description: t('teethDiagram.visitCreatedHiddenByFilter'),
      action: {
        label: t('teethDiagram.showAllVisits'),
        onClick: clearAllFilters
      }
    });
  }, [clearAllFilters, t]);

  const handleCreateVisit = useCallback(
    (options?: { treatmentPlanId?: string | null }) => {
      if (!canCreateVisit) return;
      const result = diagram.createVisit(options);
      if (result?.tempId) {
        registerVisitEntrance(result.tempId);
      }

      const scheduledAt = result?.scheduledAt ?? null;

      const visible = isVisitVisibleUnderFilters(
        scheduledAt,
        activeFilters,
        diagram.defaultDentistId,
        diagram.defaultDentistId
      );

      if (!visible) {
        showHiddenVisitToast();
      }

      return result;
    },
    [
      canCreateVisit,
      activeFilters,
      diagram,
      registerVisitEntrance,
      showHiddenVisitToast
    ]
  );

  const handleCreateVisitInTreatmentPlan = useCallback(
    (treatmentPlanId: string) => {
      return handleCreateVisit({ treatmentPlanId });
    },
    [handleCreateVisit]
  );

  const handleCreateTreatmentPlanFromVisit = useCallback(
    async (visitId: string) => {
      if (!canCreateTreatmentPlanFromVisit) {
        return;
      }

      const baseVisit = diagram.visits.find((visit) => visit.id === visitId);
      if (!baseVisit) {
        return;
      }

      if (baseVisit.treatmentPlanId) {
        const createdVisit = handleCreateVisitInTreatmentPlan(
          baseVisit.treatmentPlanId
        );
        if (!createdVisit) {
          toast.error(
            t(
              'teethDiagram.treatmentPlanVisitCreateFailed',
              "Treatment plan was created, but the new visit couldn't be added."
            )
          );
        }

        return;
      }

      if (creatingTreatmentPlanVisitIdsRef.current.has(visitId)) {
        return;
      }

      creatingTreatmentPlanVisitIdsRef.current.add(visitId);

      const tempTreatmentPlanId = `temp-treatment-plan-${crypto.randomUUID()}`;
      const treatmentPlanRenderId = tempTreatmentPlanId;
      const optimisticTitle = t(
        'teethDiagram.newTreatmentPlan',
        'New treatment plan'
      );

      const previousStandaloneShell = visitRefs.current.get(visitId);
      const entranceShellMinHeightPx = previousStandaloneShell
        ? Math.round(previousStandaloneShell.getBoundingClientRect().height)
        : null;

      if (entranceShellMinHeightPx != null) {
        setTreatmentPlanEntranceShellHeights((prev) => {
          const next = new Map(prev);
          next.set(treatmentPlanRenderId, entranceShellMinHeightPx);

          return next;
        });
      }

      registerTreatmentPlanEntrance(tempTreatmentPlanId, treatmentPlanRenderId);
      setCreatingTreatmentPlanVisitIds((prev) => {
        const next = new Set(prev);
        next.add(visitId);

        return next;
      });
      setOptimisticTreatmentPlans((prev) => [
        ...prev,
        {
          baseVisitId: visitId,
          renderId: treatmentPlanRenderId,
          plan: createFallbackTreatmentPlan(
            tempTreatmentPlanId,
            baseVisit,
            optimisticTitle
          )
        }
      ]);

      try {
        const createdPlan = await createTreatmentPlanMutation.mutateAsync({
          patientId: baseVisit.patientId,
          title: optimisticTitle,
          baseVisitId: visitId
        });

        setOptimisticTreatmentPlans((prev) =>
          prev.map((entry) =>
            entry.renderId === treatmentPlanRenderId
              ? {
                  ...entry,
                  plan: createdPlan
                }
              : entry
          )
        );
        registerTreatmentPlanEntrance(createdPlan.id, treatmentPlanRenderId);
        setCollapsedTreatmentPlanIds((prev) =>
          replaceTreatmentPlanId(prev, tempTreatmentPlanId, createdPlan.id)
        );

        const createdVisit = handleCreateVisitInTreatmentPlan(createdPlan.id);
        if (!createdVisit) {
          toast.error(
            t(
              'teethDiagram.treatmentPlanVisitCreateFailed',
              "Treatment plan was created, but the new visit couldn't be added."
            )
          );
        }
      } catch (error) {
        clearTreatmentPlanEntrance(treatmentPlanRenderId);
        setOptimisticTreatmentPlans((prev) =>
          prev.filter((entry) => entry.renderId !== treatmentPlanRenderId)
        );
        setCollapsedTreatmentPlanIds((prev) => {
          if (!prev.has(tempTreatmentPlanId)) {
            return prev;
          }

          const next = new Set(prev);
          next.delete(tempTreatmentPlanId);

          return next;
        });
        toast.error(getApiErrorMessage(error));
      } finally {
        creatingTreatmentPlanVisitIdsRef.current.delete(visitId);
        setCreatingTreatmentPlanVisitIds((prev) => {
          if (!prev.has(visitId)) {
            return prev;
          }

          const next = new Set(prev);
          next.delete(visitId);

          return next;
        });
      }
    },
    [
      canCreateTreatmentPlanFromVisit,
      clearTreatmentPlanEntrance,
      createTreatmentPlanMutation,
      diagram.visits,
      handleCreateVisitInTreatmentPlan,
      registerTreatmentPlanEntrance,
      t
    ]
  );

  const isCreatingTreatmentPlanFromVisit = useCallback(
    (visitId: string) => creatingTreatmentPlanVisitIds.has(visitId),
    [creatingTreatmentPlanVisitIds]
  );

  const handleRequestDelete = useCallback(
    (visit: VisitResponse) => {
      if (!canDeleteVisit) return;
      setPendingDeleteVisit(visit);
    },
    [canDeleteVisit]
  );

  const handleConfirmDelete = useCallback(() => {
    if (pendingDeleteVisit) {
      diagram.deleteVisit(pendingDeleteVisit.id);
      setPendingDeleteVisit(null);
    }
  }, [diagram, pendingDeleteVisit]);

  const handleRequestDeleteTreatmentPlan = useCallback(
    (payload: PendingDeleteTreatmentPlan) => {
      if (!canDeleteTreatmentPlan) return;
      if (payload.planId.startsWith('temp-treatment-plan-')) return;
      setPendingDeleteTreatmentPlan(payload);
    },
    [canDeleteTreatmentPlan]
  );

  const handleConfirmDeleteTreatmentPlan = useCallback(() => {
    if (!pendingDeleteTreatmentPlan) return;
    const snapshot = pendingDeleteTreatmentPlan;
    deleteTreatmentPlanMutation.mutate(snapshot.planId, {
      onSuccess: () => {
        if (
          diagram.selectedVisitId &&
          snapshot.visitIds.includes(diagram.selectedVisitId)
        ) {
          diagram.selectVisit(null);
        }
      }
    });
  }, [pendingDeleteTreatmentPlan, deleteTreatmentPlanMutation, diagram]);

  const sortedVisits = useMemo(() => {
    return [...diagram.visits].sort(
      (a, b) => getVisitSortTimestamp(a) - getVisitSortTimestamp(b)
    );
  }, [diagram.visits]);

  useEffect(() => {
    for (const id of visitEntranceTimeoutIdsRef.current.values()) {
      window.clearTimeout(id);
    }

    visitEntranceTimeoutIdsRef.current.clear();
    visitEntranceBaselineRef.current = false;
    knownVisitIdsForEntranceRef.current = new Set();
    setVisitEntranceIds(new Set<string>());

    for (const id of treatmentPlanEntranceTimeoutIdsRef.current.values()) {
      window.clearTimeout(id);
    }

    treatmentPlanEntranceTimeoutIdsRef.current.clear();
    treatmentPlanRenderIdByPlanIdRef.current.clear();
    setEnteringTreatmentPlanRenderIds(new Set<string>());
    setTreatmentPlanEntranceShellHeights(new Map());
  }, [patientDetail.patientId]);

  useEffect(() => {
    const currentIds = new Set(sortedVisits.map((visit) => visit.id));

    if (!visitEntranceBaselineRef.current) {
      knownVisitIdsForEntranceRef.current = currentIds;
      visitEntranceBaselineRef.current = true;

      return;
    }

    const previous = knownVisitIdsForEntranceRef.current;
    const brandNewTempIds = sortedVisits
      .map((visit) => visit.id)
      .filter((id) => !previous.has(id) && id.startsWith('temp-'));

    knownVisitIdsForEntranceRef.current = currentIds;

    if (brandNewTempIds.length === 0) {
      return;
    }

    brandNewTempIds.forEach((tempId) => {
      registerVisitEntrance(tempId);
    });
  }, [registerVisitEntrance, sortedVisits]);

  const sidebarListItems = useMemo<SidebarListItem[]>(() => {
    const treatmentPlanById = new Map(
      (treatmentPlansQuery.data?.data ?? []).map((plan) => [plan.id, plan])
    );
    const optimisticTreatmentPlanIdByVisitId = new Map(
      optimisticTreatmentPlans.map((entry) => [
        entry.baseVisitId,
        entry.plan.id
      ])
    );

    for (const entry of optimisticTreatmentPlans) {
      treatmentPlanById.set(entry.plan.id, entry.plan);
    }

    const standaloneItems: SidebarListItem[] = [];
    const groupedVisits = new Map<string, VisitResponse[]>();

    for (const visit of sortedVisits) {
      const treatmentPlanId =
        visit.treatmentPlanId ??
        optimisticTreatmentPlanIdByVisitId.get(visit.id);

      if (!treatmentPlanId) {
        standaloneItems.push({ type: 'visit', visit });
        continue;
      }

      const existingVisits = groupedVisits.get(treatmentPlanId) ?? [];
      existingVisits.push(visit);
      groupedVisits.set(treatmentPlanId, existingVisits);
    }

    const treatmentPlanItems = Array.from(groupedVisits.entries()).map(
      ([planId, visits]) => {
        const sortedPlanVisits = [...visits].sort(
          (a, b) => getVisitSortTimestamp(a) - getVisitSortTimestamp(b)
        );
        const renderId =
          treatmentPlanRenderIdByPlanIdRef.current.get(planId) ?? planId;
        const resolvedPlan =
          treatmentPlanById.get(planId) ??
          createFallbackTreatmentPlan(
            planId,
            sortedPlanVisits[0],
            t('teethDiagram.fallbackTreatmentPlanTitle', 'Treatment plan')
          );

        return {
          type: 'treatment-plan' as const,
          plan: resolvedPlan,
          renderId,
          shouldAnimateEntrance: enteringTreatmentPlanRenderIds.has(renderId),
          entranceShellMinHeightPx:
            treatmentPlanEntranceShellHeights.get(renderId),
          visits: sortedPlanVisits,
          totalPrice:
            resolvedPlan.invoice?.totalAmount != null
              ? parseNumeric(resolvedPlan.invoice.totalAmount)
              : sortedPlanVisits.reduce(
                  (sum, currentVisit) => sum + currentVisit.totalPrice,
                  0
                ),
          invoiceId: resolvedPlan.invoice?.id ?? null,
          invoiceStatus: resolvedPlan.invoice?.status ?? null,
          invoicePaidAmount:
            resolvedPlan.invoice?.paidAmount != null
              ? parseNumeric(resolvedPlan.invoice.paidAmount)
              : 0
        };
      }
    );

    return [...standaloneItems, ...treatmentPlanItems].sort(
      (a, b) => getSidebarListItemTimestamp(a) - getSidebarListItemTimestamp(b)
    );
  }, [
    enteringTreatmentPlanRenderIds,
    optimisticTreatmentPlans,
    sortedVisits,
    t,
    treatmentPlanEntranceShellHeights,
    treatmentPlansQuery.data?.data
  ]);

  const visitTreatmentPlanMap = useMemo(() => {
    const map = new Map<string, string>();

    for (const item of sidebarListItems) {
      if (item.type !== 'treatment-plan') continue;

      for (const visit of item.visits) {
        map.set(visit.id, item.plan.id);
      }
    }

    return map;
  }, [sidebarListItems]);

  const toggleTreatmentPlanCollapsed = useCallback(
    (treatmentPlanId: string) => {
      setCollapsedTreatmentPlanIds((prev) => {
        const next = new Set(prev);
        if (next.has(treatmentPlanId)) {
          next.delete(treatmentPlanId);
        } else {
          next.add(treatmentPlanId);
        }

        return next;
      });
    },
    []
  );

  useEffect(() => {
    if (optimisticTreatmentPlans.length === 0) {
      return;
    }

    setOptimisticTreatmentPlans((prev) => {
      const next = prev.filter((entry) => {
        const baseVisit = diagram.visits.find(
          (visit) => visit.id === entry.baseVisitId
        );

        if (!baseVisit) {
          return false;
        }

        if (entry.plan.id.startsWith('temp-treatment-plan-')) {
          return true;
        }

        return baseVisit.treatmentPlanId !== entry.plan.id;
      });

      return next.length === prev.length ? prev : next;
    });
  }, [diagram.visits, optimisticTreatmentPlans.length]);

  useEffect(() => {
    if (!diagram.selectedVisitId) {
      previousSelectedVisitIdRef.current = null;
      previousSelectedTreatmentPlanIdRef.current = null;

      return;
    }

    const parentTreatmentPlanId =
      visitTreatmentPlanMap.get(diagram.selectedVisitId) ?? null;
    const didSelectionContextChange =
      previousSelectedVisitIdRef.current !== diagram.selectedVisitId ||
      previousSelectedTreatmentPlanIdRef.current !== parentTreatmentPlanId;

    previousSelectedVisitIdRef.current = diagram.selectedVisitId;
    previousSelectedTreatmentPlanIdRef.current = parentTreatmentPlanId;

    if (
      didSelectionContextChange &&
      parentTreatmentPlanId &&
      collapsedTreatmentPlanIds.has(parentTreatmentPlanId)
    ) {
      setCollapsedTreatmentPlanIds((prev) => {
        const next = new Set(prev);
        next.delete(parentTreatmentPlanId);

        return next;
      });
    }
  }, [
    diagram.selectedVisitId,
    collapsedTreatmentPlanIds,
    visitTreatmentPlanMap
  ]);

  return {
    t,
    locale: i18n.language,
    diagram,
    isMobile,
    useDrawerMode,
    direction,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    handlePayInvoice,
    handlePayTreatmentPlanInvoice: handlePayInvoiceById,
    prefetchInvoice,
    prefetchTreatmentPlanInvoice: prefetchInvoiceById,
    handleGoToCalendar,
    handleGoToPatientInformation,
    sortedVisits,
    sidebarListItems,
    activeFilters,
    toggleFilter,
    currentDentistId: diagram.defaultDentistId,
    isFilterChanging,
    createVisit: handleCreateVisit,
    createVisitInTreatmentPlan: handleCreateVisitInTreatmentPlan,
    createTreatmentPlanFromVisit: handleCreateTreatmentPlanFromVisit,
    isCreatingTreatmentPlanFromVisit,
    isCreatingVisit:
      createTreatmentPlanMutation.isPending ||
      creatingTreatmentPlanVisitIds.size > 0,
    useVisits,
    visitRefs,
    collapsedTreatmentPlanIds,
    toggleTreatmentPlanCollapsed,
    isTreatmentPlansLoading: treatmentPlansQuery.isLoading,
    pendingDeleteVisit,
    setPendingDeleteVisit,
    handleRequestDelete,
    handleConfirmDelete,
    pendingDeleteTreatmentPlan,
    setPendingDeleteTreatmentPlan,
    handleRequestDeleteTreatmentPlan,
    handleConfirmDeleteTreatmentPlan,
    canCreateVisit,
    canCreateTreatmentPlanFromVisit,
    canDeleteVisit,
    canDeleteTreatmentPlan,
    canPayInvoice,
    visitEntranceIds
  };
}
