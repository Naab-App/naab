import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  invoiceFunctions,
  treatmentPlanFunctions
} from '@/lib/convex/client-functions';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import type { TreatmentPlanListItem } from '@/lib/convex/data/treatment-plans';
import { hooks as treatmentPlansHooks } from '@/lib/convex/data/treatment-plans';
import type { VisitListFilters, VisitResponse } from '@/lib/convex/data/visits';
import { getAppErrorMessage } from '@/lib/errors';
import { useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useDialogsStore } from '@/stores/dialogs/store';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { parseNumeric } from '@/utils/common/currency';
import {
  clearPatientVisitHighlightId,
  readPatientVisitHighlightId,
  subscribeToPatientVisitHighlight
} from '@/utils/core/patient-visit-highlight';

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
      visits: VisitResponse[];
      totalPrice: number;
      invoiceId: string | null;
      invoiceStatus: string | null;
      invoicePaidAmount: number;
    };

export type SidebarVisitsHook = ReturnType<typeof useSidebarVisits>;

interface SidebarVisitsPropsHook {
  diagram: TeethDiagramHook;
  patientDetail: PatientDetailHook;
  onFiltersChange: (filters: VisitListFilters) => void;
}

const VISIT_NOTIFICATION_HIGHLIGHT_MS = 2200;
const TREATMENT_PLAN_HIGHLIGHT_MS = 2200;

interface PendingTreatmentPlanEntry {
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

function pickPrimaryInvoiceFromPlanVisits(
  diagramVisitsInPlan: VisitResponse[]
): { invoiceId: string | null; invoiceStatus: string | null } {
  const sorted = [...diagramVisitsInPlan].sort(
    (a, b) => getVisitSortTimestamp(a) - getVisitSortTimestamp(b)
  );

  for (const visit of sorted) {
    if (!visit.invoiceId) continue;
    const status = visit.invoiceStatus;
    if (status !== 'paid') {
      return { invoiceId: visit.invoiceId, invoiceStatus: status ?? null };
    }
  }

  for (const visit of sorted) {
    if (visit.invoiceId) {
      return {
        invoiceId: visit.invoiceId,
        invoiceStatus: visit.invoiceStatus ?? null
      };
    }
  }

  return { invoiceId: null, invoiceStatus: null };
}

function sumVisitInvoicePaidAmounts(visits: VisitResponse[]): number {
  return visits.reduce((sum, v) => {
    if (!v.invoiceId) return sum;

    return sum + (v.invoicePaidAmount ?? 0);
  }, 0);
}

function resolveTreatmentPlanSidebarInvoice(
  plan: TreatmentPlanListItem,
  diagramVisitsInPlan: VisitResponse[]
): {
  invoiceId: string | null;
  invoiceStatus: string | null;
  invoicePaidAmount: number;
} {
  if (plan.invoice?.id) {
    return {
      invoiceId: plan.invoice.id,
      invoiceStatus: plan.invoice.status ?? null,
      invoicePaidAmount:
        plan.invoice.paidAmount != null
          ? parseNumeric(plan.invoice.paidAmount)
          : 0
    };
  }

  const primary = pickPrimaryInvoiceFromPlanVisits(diagramVisitsInPlan);

  return {
    invoiceId: primary.invoiceId,
    invoiceStatus: primary.invoiceStatus,
    invoicePaidAmount: sumVisitInvoicePaidAmounts(diagramVisitsInPlan)
  };
}

function getTreatmentPlanSidebarTotalPrice(
  plan: TreatmentPlanListItem,
  diagramVisits: VisitResponse[]
): number {
  const invoiceTotal =
    plan.invoice?.totalAmount != null
      ? parseNumeric(plan.invoice.totalAmount)
      : null;

  if (invoiceTotal != null && invoiceTotal > 0) {
    return invoiceTotal;
  }

  const visitIds = new Set(diagramVisits.map((v) => v.id));
  const sumFromPlanApi = plan.visits.reduce((sum, row) => {
    if (!visitIds.has(row.id)) {
      return sum;
    }

    return sum + parseNumeric(row.totalPrice);
  }, 0);

  if (sumFromPlanApi > 0) {
    return sumFromPlanApi;
  }

  const sumFromDiagramVisits = diagramVisits.reduce(
    (sum, v) => sum + parseNumeric(v.totalPrice),
    0
  );

  if (sumFromDiagramVisits > 0) {
    return sumFromDiagramVisits;
  }

  return invoiceTotal ?? 0;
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

const collapsedTreatmentPlanIdsByPatientId = new Map<string, Set<string>>();

function readCollapsedTreatmentPlanIds(patientId: string | null | undefined) {
  if (!patientId) {
    return new Set<string>();
  }

  return new Set(collapsedTreatmentPlanIdsByPatientId.get(patientId) ?? []);
}

function hasCollapsedTreatmentPlanIdsCache(
  patientId: string | null | undefined
) {
  return !!patientId && collapsedTreatmentPlanIdsByPatientId.has(patientId);
}

function writeCollapsedTreatmentPlanIds(
  patientId: string | null | undefined,
  ids: Set<string>
) {
  if (!patientId) {
    return;
  }

  if (ids.size === 0) {
    collapsedTreatmentPlanIdsByPatientId.delete(patientId);

    return;
  }

  collapsedTreatmentPlanIdsByPatientId.set(patientId, new Set(ids));
}

function getSidebarListItemTimestamp(item: SidebarListItem): number {
  if (item.type === 'visit') {
    return getVisitSortTimestamp(item.visit);
  }

  const firstVisit = item.visits[0];

  return firstVisit ? getVisitSortTimestamp(firstVisit) : 0;
}

export function useSidebarVisits(props: SidebarVisitsPropsHook) {
  const { t, i18n } = useTranslation();
  const { diagram, patientDetail, onFiltersChange } = props;
  const treatmentPlanIdFromUrl = useSearch({
    from: '/_app/patients_/$patientId',
    select: (search) => search.treatmentPlanId ?? null
  });
  const openDialog = useDialogsStore((state) => state.open);
  const { isMobile, isBelow } = useBreakpoint();
  const direction = useDirection();
  const useDrawerMode = isBelow('xl');
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);
  const visitRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const treatmentPlanRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const visitHighlightTimeoutRef = useRef<number | null>(null);
  const treatmentPlanHighlightTimeoutRef = useRef<number | null>(null);
  const creatingTreatmentPlanVisitIdsRef = useRef<Set<string>>(new Set());
  const treatmentPlanRenderIdByPlanIdRef = useRef<Map<string, string>>(
    new Map()
  );
  const previousSelectedVisitIdRef = useRef<string | null>(null);
  const previousSelectedTreatmentPlanIdRef = useRef<string | null>(null);
  const skipNextTreatmentPlanAutoExpandRef = useRef(
    hasCollapsedTreatmentPlanIdsCache(patientDetail.patientId)
  );
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState<Set<VisitFilter>>(
    new Set()
  );
  const [isFilterChanging, setIsFilterChanging] = useState(false);
  const [collapsedTreatmentPlanIds, setCollapsedTreatmentPlanIds] = useState<
    Set<string>
  >(() => readCollapsedTreatmentPlanIds(patientDetail.patientId));
  const [creatingTreatmentPlanVisitIds, setCreatingTreatmentPlanVisitIds] =
    useState<Set<string>>(new Set());
  const [pendingTreatmentPlans, setPendingTreatmentPlans] = useState<
    PendingTreatmentPlanEntry[]
  >([]);
  const [pendingDeleteVisit, setPendingDeleteVisit] =
    useState<VisitResponse | null>(null);
  const [pendingDeleteTreatmentPlan, setPendingDeleteTreatmentPlan] =
    useState<PendingDeleteTreatmentPlan | null>(null);
  const [visitHighlightTargetId, setVisitHighlightTargetId] = useState(() =>
    readPatientVisitHighlightId()
  );
  const [treatmentPlanHighlightTargetId, setTreatmentPlanHighlightTargetId] =
    useState(() => treatmentPlanIdFromUrl);
  const [highlightedTreatmentPlanId, setHighlightedTreatmentPlanId] = useState<
    string | undefined
  >();
  const [highlightedVisitId, setHighlightedVisitId] = useState<
    string | undefined
  >();
  const treatmentPlansQuery = treatmentPlansHooks.useGetTreatmentPlans(
    patientDetail.patientId
      ? {
          patientId: patientDetail.patientId,
          limit: 100,
          sortBy: 'createdAt',
          sortOrder: 'asc'
        }
      : undefined,
    {
      enabled: !!patientDetail.patientId
    }
  );
  const updateCollapsedTreatmentPlanIds = useCallback(
    (updater: (prev: Set<string>) => Set<string>) => {
      setCollapsedTreatmentPlanIds((prev) => {
        const next = updater(prev);
        writeCollapsedTreatmentPlanIds(patientDetail.patientId, next);

        return next;
      });
    },
    [patientDetail.patientId]
  );
  const createTreatmentPlanMutation =
    treatmentPlansHooks.useCreateTreatmentPlan();
  const deleteTreatmentPlanMutation =
    treatmentPlansHooks.useDeleteTreatmentPlan({
      onSuccess: () => {
        toast.success(t('teethDiagram.deleteTreatmentPlanDialog.success'));
      },
      onError: (error) => {
        toast.error(getAppErrorMessage(error));
      }
    });

  useEffect(() => {
    skipNextTreatmentPlanAutoExpandRef.current =
      hasCollapsedTreatmentPlanIdsCache(patientDetail.patientId);
    setCollapsedTreatmentPlanIds(
      readCollapsedTreatmentPlanIds(patientDetail.patientId)
    );
  }, [patientDetail.patientId]);

  useEffect(() => {
    if (!diagram.isVisitsLoading && isFilterChanging) {
      setIsFilterChanging(false);
    }
  }, [diagram.isVisitsLoading, isFilterChanging]);

  useEffect(() => {
    return () => {
      if (visitHighlightTimeoutRef.current !== null) {
        window.clearTimeout(visitHighlightTimeoutRef.current);
        visitHighlightTimeoutRef.current = null;
      }
      if (treatmentPlanHighlightTimeoutRef.current !== null) {
        window.clearTimeout(treatmentPlanHighlightTimeoutRef.current);
        treatmentPlanHighlightTimeoutRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const pendingVisitHighlightId = readPatientVisitHighlightId();
    if (pendingVisitHighlightId) {
      setVisitHighlightTargetId(pendingVisitHighlightId);
    }

    return subscribeToPatientVisitHighlight(setVisitHighlightTargetId);
  }, []);

  useEffect(() => {
    if (treatmentPlanIdFromUrl) {
      setTreatmentPlanHighlightTargetId(treatmentPlanIdFromUrl);
    }
  }, [treatmentPlanIdFromUrl]);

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
      if (!invoiceId || invoiceStatus === 'paid') {
        return;
      }

      void invoiceFunctions.getInvoice(invoiceId).catch(() => undefined);
    },
    []
  );

  const prefetchTreatmentPlanInvoice = useCallback(
    (
      invoiceId?: string | null,
      invoiceStatus?: string | null,
      treatmentPlanId?: string | null,
      planVisits?: VisitResponse[]
    ) => {
      if (invoiceId && invoiceStatus !== 'paid') {
        prefetchInvoiceById(invoiceId, invoiceStatus);

        return;
      }

      if (invoiceStatus === 'paid') {
        return;
      }

      const primary =
        planVisits && planVisits.length > 0
          ? pickPrimaryInvoiceFromPlanVisits(planVisits)
          : null;

      if (primary?.invoiceId && primary.invoiceStatus !== 'paid') {
        prefetchInvoiceById(primary.invoiceId, primary.invoiceStatus);

        return;
      }

      if (
        treatmentPlanId &&
        !treatmentPlanId.startsWith('local-treatment-plan-')
      ) {
        void treatmentPlanFunctions
          .getTreatmentPlan(treatmentPlanId)
          .catch(() => undefined);
      }
    },
    [prefetchInvoiceById]
  );

  const handlePayInvoiceById = useCallback(
    async (invoiceId?: string | null, invoiceStatus?: string | null) => {
      if (!invoiceId) return;
      if (invoiceStatus === 'paid') {
        return;
      }

      try {
        const invoice = await invoiceFunctions.getInvoice(invoiceId);
        flushSync(() => {
          openDialog('payment', {
            invoice: invoice as InvoiceListItem,
            source: 'sales',
            visitDetails: null
          });
        });
      } catch (error) {
        toast.error(getAppErrorMessage(error));
      }
    },
    [openDialog]
  );

  const handlePayTreatmentPlanInvoice = useCallback(
    async (
      invoiceId: string | null,
      invoiceStatus: string | null,
      treatmentPlanId: string,
      planVisits?: VisitResponse[]
    ) => {
      let resolvedInvoiceId = invoiceId;
      let resolvedStatus = invoiceStatus;

      if (!resolvedInvoiceId && planVisits?.length) {
        const primary = pickPrimaryInvoiceFromPlanVisits(planVisits);
        resolvedInvoiceId = primary.invoiceId;
        resolvedStatus = primary.invoiceStatus;
      }

      if (
        !resolvedInvoiceId &&
        treatmentPlanId &&
        !treatmentPlanId.startsWith('local-treatment-plan-')
      ) {
        try {
          const plan =
            await treatmentPlanFunctions.getTreatmentPlan(treatmentPlanId);
          resolvedInvoiceId = plan.invoice?.id ?? null;
          resolvedStatus = plan.invoice?.status ?? null;
        } catch (error) {
          toast.error(getAppErrorMessage(error));

          return;
        }
      }

      if (!resolvedInvoiceId) {
        toast.error(t('errors.default'));

        return;
      }

      await handlePayInvoiceById(resolvedInvoiceId, resolvedStatus);
    },
    [handlePayInvoiceById, t]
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
      const result = diagram.createVisit(options);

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
    [activeFilters, diagram, showHiddenVisitToast]
  );

  const handleCreateVisitInTreatmentPlan = useCallback(
    (treatmentPlanId: string) => {
      return handleCreateVisit({ treatmentPlanId });
    },
    [handleCreateVisit]
  );

  const handleCreateTreatmentPlanFromVisit = useCallback(
    async (visitId: string) => {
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

      const localTreatmentPlanId = `local-treatment-plan-${crypto.randomUUID()}`;
      const treatmentPlanRenderId = localTreatmentPlanId;
      const defaultPlanTitle = t(
        'teethDiagram.newTreatmentPlan',
        'New treatment plan'
      );

      treatmentPlanRenderIdByPlanIdRef.current.set(
        localTreatmentPlanId,
        treatmentPlanRenderId
      );
      setCreatingTreatmentPlanVisitIds((prev) => {
        const next = new Set(prev);
        next.add(visitId);

        return next;
      });
      setPendingTreatmentPlans((prev) => [
        ...prev,
        {
          baseVisitId: visitId,
          renderId: treatmentPlanRenderId,
          plan: createFallbackTreatmentPlan(
            localTreatmentPlanId,
            baseVisit,
            defaultPlanTitle
          )
        }
      ]);

      try {
        const createdPlan = await createTreatmentPlanMutation.mutateAsync({
          patientId: baseVisit.patientId,
          title: defaultPlanTitle,
          baseVisitId: visitId,
          clientTempId: localTreatmentPlanId
        });

        setPendingTreatmentPlans((prev) =>
          prev.map((entry) =>
            entry.renderId === treatmentPlanRenderId
              ? {
                  ...entry,
                  plan: createdPlan
                }
              : entry
          )
        );
        treatmentPlanRenderIdByPlanIdRef.current.set(
          createdPlan.id,
          treatmentPlanRenderId
        );
        updateCollapsedTreatmentPlanIds((prev) =>
          replaceTreatmentPlanId(prev, localTreatmentPlanId, createdPlan.id)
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
        setPendingTreatmentPlans((prev) =>
          prev.filter((entry) => entry.renderId !== treatmentPlanRenderId)
        );
        updateCollapsedTreatmentPlanIds((prev) => {
          if (!prev.has(localTreatmentPlanId)) {
            return prev;
          }

          const next = new Set(prev);
          next.delete(localTreatmentPlanId);

          return next;
        });
        toast.error(getAppErrorMessage(error));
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
      createTreatmentPlanMutation,
      diagram.visits,
      handleCreateVisitInTreatmentPlan,
      patientDetail.patientId,
      t,
      updateCollapsedTreatmentPlanIds
    ]
  );

  const isCreatingTreatmentPlanFromVisit = useCallback(
    (visitId: string) => creatingTreatmentPlanVisitIds.has(visitId),
    [creatingTreatmentPlanVisitIds]
  );

  const handleRequestDelete = useCallback((visit: VisitResponse) => {
    setPendingDeleteVisit(visit);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (pendingDeleteVisit) {
      diagram.deleteVisit(pendingDeleteVisit.id);
      setPendingDeleteVisit(null);
    }
  }, [diagram, pendingDeleteVisit]);

  const handleRequestDeleteTreatmentPlan = useCallback(
    (payload: PendingDeleteTreatmentPlan) => {
      if (payload.planId.startsWith('local-treatment-plan-')) return;
      setPendingDeleteTreatmentPlan(payload);
    },
    []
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
    treatmentPlanRenderIdByPlanIdRef.current.clear();
  }, [patientDetail.patientId]);

  const sidebarListItems = useMemo<SidebarListItem[]>(() => {
    const treatmentPlanById = new Map(
      (treatmentPlansQuery.data?.data ?? []).map((plan) => [plan.id, plan])
    );
    const pendingTreatmentPlanIdByVisitId = new Map(
      pendingTreatmentPlans.map((entry) => [entry.baseVisitId, entry.plan.id])
    );

    for (const entry of pendingTreatmentPlans) {
      treatmentPlanById.set(entry.plan.id, entry.plan);
    }

    const standaloneItems: SidebarListItem[] = [];
    const groupedVisits = new Map<string, VisitResponse[]>();

    for (const visit of sortedVisits) {
      const treatmentPlanId =
        visit.treatmentPlanId ?? pendingTreatmentPlanIdByVisitId.get(visit.id);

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

        const planInvoice = resolveTreatmentPlanSidebarInvoice(
          resolvedPlan,
          sortedPlanVisits
        );

        return {
          type: 'treatment-plan' as const,
          plan: resolvedPlan,
          renderId,
          visits: sortedPlanVisits,
          totalPrice: getTreatmentPlanSidebarTotalPrice(
            resolvedPlan,
            sortedPlanVisits
          ),
          invoiceId: planInvoice.invoiceId,
          invoiceStatus: planInvoice.invoiceStatus,
          invoicePaidAmount: planInvoice.invoicePaidAmount
        };
      }
    );

    return [...standaloneItems, ...treatmentPlanItems].sort(
      (a, b) => getSidebarListItemTimestamp(a) - getSidebarListItemTimestamp(b)
    );
  }, [pendingTreatmentPlans, sortedVisits, t, treatmentPlansQuery.data?.data]);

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
      updateCollapsedTreatmentPlanIds((prev) => {
        const next = new Set(prev);
        if (next.has(treatmentPlanId)) {
          next.delete(treatmentPlanId);
        } else {
          next.add(treatmentPlanId);
        }

        return next;
      });
    },
    [updateCollapsedTreatmentPlanIds]
  );

  useEffect(() => {
    if (pendingTreatmentPlans.length === 0) {
      return;
    }

    setPendingTreatmentPlans((prev) => {
      const next = prev.filter((entry) => {
        const baseVisit = diagram.visits.find(
          (visit) => visit.id === entry.baseVisitId
        );

        if (!baseVisit) {
          return false;
        }

        if (entry.plan.id.startsWith('local-treatment-plan-')) {
          return true;
        }

        return baseVisit.treatmentPlanId !== entry.plan.id;
      });

      return next.length === prev.length ? prev : next;
    });
  }, [diagram.visits, pendingTreatmentPlans.length]);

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

    if (skipNextTreatmentPlanAutoExpandRef.current) {
      skipNextTreatmentPlanAutoExpandRef.current = false;

      return;
    }

    if (
      didSelectionContextChange &&
      parentTreatmentPlanId &&
      collapsedTreatmentPlanIds.has(parentTreatmentPlanId)
    ) {
      updateCollapsedTreatmentPlanIds((prev) => {
        const next = new Set(prev);
        next.delete(parentTreatmentPlanId);

        return next;
      });
    }
  }, [
    diagram.selectedVisitId,
    collapsedTreatmentPlanIds,
    updateCollapsedTreatmentPlanIds,
    visitTreatmentPlanMap
  ]);

  useEffect(() => {
    if (!treatmentPlanHighlightTargetId) {
      return;
    }

    const targetPlanId = treatmentPlanHighlightTargetId;
    const hasTargetPlan = sidebarListItems.some(
      (item) => item.type === 'treatment-plan' && item.plan.id === targetPlanId
    );

    if (!hasTargetPlan) {
      return;
    }

    if (collapsedTreatmentPlanIds.has(targetPlanId)) {
      updateCollapsedTreatmentPlanIds((prev) => {
        const next = new Set(prev);
        next.delete(targetPlanId);

        return next;
      });
    }

    setHighlightedTreatmentPlanId(targetPlanId);
    setTreatmentPlanHighlightTargetId(null);

    window.requestAnimationFrame(() => {
      treatmentPlanRefs.current.get(targetPlanId)?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    });

    if (treatmentPlanHighlightTimeoutRef.current !== null) {
      window.clearTimeout(treatmentPlanHighlightTimeoutRef.current);
    }

    treatmentPlanHighlightTimeoutRef.current = window.setTimeout(() => {
      setHighlightedTreatmentPlanId((current) =>
        current === targetPlanId ? undefined : current
      );
      treatmentPlanHighlightTimeoutRef.current = null;
    }, TREATMENT_PLAN_HIGHLIGHT_MS);
  }, [
    collapsedTreatmentPlanIds,
    sidebarListItems,
    treatmentPlanHighlightTargetId,
    updateCollapsedTreatmentPlanIds
  ]);

  useEffect(() => {
    if (!visitHighlightTargetId) {
      return;
    }
    if (diagram.selectedVisitId !== visitHighlightTargetId) {
      return;
    }
    const hasTargetVisit = sortedVisits.some(
      (visit) => visit.id === visitHighlightTargetId
    );
    if (!hasTargetVisit) {
      return;
    }

    setHighlightedVisitId(visitHighlightTargetId);
    clearPatientVisitHighlightId();
    setVisitHighlightTargetId(null);

    if (visitHighlightTimeoutRef.current !== null) {
      window.clearTimeout(visitHighlightTimeoutRef.current);
    }

    visitHighlightTimeoutRef.current = window.setTimeout(() => {
      setHighlightedVisitId((current) =>
        current === visitHighlightTargetId ? undefined : current
      );
      visitHighlightTimeoutRef.current = null;
    }, VISIT_NOTIFICATION_HIGHLIGHT_MS);
  }, [diagram.selectedVisitId, sortedVisits, visitHighlightTargetId]);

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
    handlePayTreatmentPlanInvoice,
    prefetchInvoice,
    prefetchTreatmentPlanInvoice,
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
    treatmentPlanRefs,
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
    canCreateVisit: true,
    canCreateTreatmentPlanFromVisit: true,
    canDeleteVisit: true,
    canDeleteTreatmentPlan: true,
    canPayInvoice: true,
    highlightedVisitId,
    highlightedTreatmentPlanId
  };
}
