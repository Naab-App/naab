import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import { hooks as treatmentPlansHooks } from '@/lib/convex/data/treatment-plans';
import { isOptimisticTreatmentPlanId } from '@/lib/convex/data/treatment-plans/optimistics';
import type { VisitListFilters, VisitResponse } from '@/lib/convex/data/visits';
import { getErrorMessage } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
import { useInvoicePermissions } from '@/hooks/common/invoice-permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import {
  hasCollapsedTreatmentPlanIdsCache,
  readCollapsedTreatmentPlanIds,
  writeCollapsedTreatmentPlanIds
} from '@/hooks/pages/_app/patient-detail/sidebar-visits/collapsed-plans-cache';
import {
  CREATED_TREATMENT_PLAN_VISIT_DURATION_MS,
  TREATMENT_PLAN_HIGHLIGHT_MS,
  VISIT_NOTIFICATION_HIGHLIGHT_MS,
  VISITS_DRAWER_MODE_MAX_WIDTH_PX
} from '@/hooks/pages/_app/patient-detail/sidebar-visits/constants';
import {
  buildFiltersFromSet,
  isVisitVisibleUnderFilters
} from '@/hooks/pages/_app/patient-detail/sidebar-visits/filters';
import { buildSidebarListItems } from '@/hooks/pages/_app/patient-detail/sidebar-visits/sidebar-list-items';
import type {
  PendingDeleteTreatmentPlan,
  SidebarListItem,
  SidebarTreatmentPlanListItem,
  SidebarVisitsPropsHook,
  VisitFilter
} from '@/hooks/pages/_app/patient-detail/sidebar-visits/types';
import { getVisitCreatedTimestamp } from '@/hooks/pages/_app/patient-detail/sidebar-visits/visit-time';
import { useDialogsStore } from '@/stores/dialogs/store';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  clearPatientTreatmentPlanHighlightId,
  clearPatientVisitHighlightId,
  readPatientTreatmentPlanHighlightId,
  readPatientVisitHighlightId,
  subscribeToPatientTreatmentPlanHighlight,
  subscribeToPatientVisitHighlight
} from '@/utils/core/notifications/patient-visit-highlight';

export type { SidebarVisitsPropsHook } from '@/hooks/pages/_app/patient-detail/sidebar-visits/types';
export type SidebarVisitsHook = ReturnType<typeof useSidebarVisits>;

export function useSidebarVisits(props: SidebarVisitsPropsHook) {
  const { t, i18n } = useTranslation();
  const openDialog = useDialogsStore((state) => state.open);
  const permissions = usePermissions();
  const invoicePermissions = useInvoicePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const { isMobile, width } = useBreakpoint();
  const direction = useDirection();
  const useDrawerMode = width < VISITS_DRAWER_MODE_MAX_WIDTH_PX;
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);
  const visitRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const treatmentPlanRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const diagramVisitsRef = useRef(props.diagram.visits);
  const visitHighlightTimeoutRef = useRef<number | null>(null);
  const treatmentPlanHighlightTimeoutRef = useRef<number | null>(null);
  const creatingTreatmentPlanVisitIdsRef = useRef<Set<string>>(new Set());
  const pendingTreatmentPlanCreateKeysRef = useRef<Set<string>>(new Set());
  const treatmentPlanRenderIdByPlanIdRef = useRef<Map<string, string>>(
    new Map()
  );
  const previousSelectedVisitIdRef = useRef<string | null>(null);
  const previousSelectedTreatmentPlanIdRef = useRef<string | null>(null);
  const skipNextTreatmentPlanAutoExpandRef = useRef(
    hasCollapsedTreatmentPlanIdsCache(props.patientDetail.patientId)
  );
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState<Set<VisitFilter>>(
    new Set()
  );
  const [isFilterChanging, setIsFilterChanging] = useState(false);
  const [collapsedTreatmentPlanIds, setCollapsedTreatmentPlanIds] = useState<
    Set<string>
  >(() => readCollapsedTreatmentPlanIds(props.patientDetail.patientId));
  const [creatingTreatmentPlanVisitIds, setCreatingTreatmentPlanVisitIds] =
    useState<Set<string>>(new Set());
  const [serverCreatedTreatmentPlans, setServerCreatedTreatmentPlans] =
    useState<SidebarTreatmentPlanListItem[]>([]);
  const [pendingDeleteVisit, setPendingDeleteVisit] =
    useState<VisitResponse | null>(null);
  const [pendingDeleteTreatmentPlan, setPendingDeleteTreatmentPlan] =
    useState<PendingDeleteTreatmentPlan | null>(null);
  const [visitHighlightTargetId, setVisitHighlightTargetId] = useState(() =>
    readPatientVisitHighlightId()
  );
  const [treatmentPlanHighlightTargetId, setTreatmentPlanHighlightTargetId] =
    useState(() => readPatientTreatmentPlanHighlightId());
  const [highlightedTreatmentPlanId, setHighlightedTreatmentPlanId] = useState<
    string | undefined
  >();
  const [highlightedVisitId, setHighlightedVisitId] = useState<
    string | undefined
  >();
  const treatmentPlansQuery = treatmentPlansHooks.useGetTreatmentPlans(
    props.patientDetail.patientId
      ? {
          patientId: props.patientDetail.patientId,
          limit: 100,
          sortBy: 'createdAt',
          sortOrder: 'desc'
        }
      : undefined,
    {
      enabled: !!props.patientDetail.patientId
    }
  );
  const updateCollapsedTreatmentPlanIds = useCallback(
    (updater: (prev: Set<string>) => Set<string>) => {
      setCollapsedTreatmentPlanIds((prev) => {
        const next = updater(prev);
        writeCollapsedTreatmentPlanIds(props.patientDetail.patientId, next);

        return next;
      });
    },
    [props.patientDetail.patientId]
  );
  const clearCreatingTreatmentPlanVisitIds = useCallback(
    (keys: Iterable<string>) => {
      for (const key of keys) {
        creatingTreatmentPlanVisitIdsRef.current.delete(key);
      }

      setCreatingTreatmentPlanVisitIds((prev) => {
        let changed = false;
        const next = new Set(prev);

        for (const key of keys) {
          if (next.delete(key)) {
            changed = true;
          }
        }

        return changed ? next : prev;
      });
    },
    []
  );

  const createTreatmentPlanMutation =
    treatmentPlansHooks.useCreateTreatmentPlan({
      onOptimistic: (optimisticTreatmentPlan) => {
        if (optimisticTreatmentPlan.optimisticVisitId) {
          props.diagram.selectVisit(optimisticTreatmentPlan.optimisticVisitId);
        }
      },
      onSuccess: (createdPlan) => {
        setServerCreatedTreatmentPlans((prev) => {
          if (prev.some((plan) => plan.id === createdPlan.id)) {
            return prev;
          }

          return [...prev, createdPlan];
        });

        if (createdPlan.createdVisitId) {
          props.diagram.selectVisit(createdPlan.createdVisitId);
        }
      },
      onSettled: () => {
        const keys = pendingTreatmentPlanCreateKeysRef.current;
        if (keys.size === 0) {
          return;
        }

        clearCreatingTreatmentPlanVisitIds(keys);
        pendingTreatmentPlanCreateKeysRef.current = new Set();
      }
    });
  const deleteTreatmentPlanMutation =
    treatmentPlansHooks.useDeleteTreatmentPlan({
      onSuccess: () => {
        toast.success(t('teethDiagram.deleteTreatmentPlanDialog.success'));
      },
      onError: (error) => {
        toast.error(getErrorMessage(error));
      }
    });

  diagramVisitsRef.current = props.diagram.visits;

  useEffect(() => {
    skipNextTreatmentPlanAutoExpandRef.current =
      hasCollapsedTreatmentPlanIdsCache(props.patientDetail.patientId);
    setCollapsedTreatmentPlanIds(
      readCollapsedTreatmentPlanIds(props.patientDetail.patientId)
    );
    setServerCreatedTreatmentPlans([]);
  }, [props.patientDetail.patientId]);

  useEffect(() => {
    if (!props.diagram.isVisitsLoading && isFilterChanging) {
      setIsFilterChanging(false);
    }
  }, [props.diagram.isVisitsLoading, isFilterChanging]);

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
    const pendingTreatmentPlanHighlightId =
      readPatientTreatmentPlanHighlightId();
    if (pendingTreatmentPlanHighlightId) {
      setTreatmentPlanHighlightTargetId(pendingTreatmentPlanHighlightId);
    }

    return subscribeToPatientTreatmentPlanHighlight(
      setTreatmentPlanHighlightTargetId
    );
  }, []);

  const toggleFilter = useCallback(
    (filter: VisitFilter) => {
      setIsFilterChanging(true);
      setActiveFilters((prev) => {
        if (prev.has(filter)) {
          const next = new Set<VisitFilter>();
          props.onFiltersChange(
            buildFiltersFromSet(next, props.diagram.defaultDentistId)
          );

          return next;
        }

        const next = new Set<VisitFilter>([filter]);
        props.onFiltersChange(
          buildFiltersFromSet(next, props.diagram.defaultDentistId)
        );

        return next;
      });
    },
    [props.diagram.defaultDentistId, props.onFiltersChange]
  );

  const handleGoToCalendar = useCallback(() => {
    props.patientDetail.setActiveTab('visit-history');
  }, [props.patientDetail]);

  const handleGoToPatientInformation = useCallback(() => {
    props.patientDetail.setActiveTab('patient-information');
  }, [props.patientDetail]);

  const canViewInvoiceForVisit = useCallback(
    (visit: VisitResponse): boolean =>
      invoicePermissions.canViewForDentist(visit.dentistId),
    [invoicePermissions]
  );

  const canViewInvoiceForVisits = useCallback(
    (visits: VisitResponse[]): boolean =>
      visits.length > 0 && visits.every(canViewInvoiceForVisit),
    [canViewInvoiceForVisit]
  );

  const handlePayInvoice = useCallback(
    (invoice: InvoiceListItem | null | undefined) => {
      if (!invoice) {
        toast.info(t('teethDiagram.payInvoiceUnavailable'));

        return;
      }

      if (invoice.status === 'paid') {
        return;
      }
      if (isOptimisticInvoiceId(invoice.id)) {
        return;
      }

      flushSync(() => {
        openDialog('payment', {
          invoice,
          source: 'sales',
          visitDetails: null
        });
      });
    },
    [openDialog, t]
  );

  const handlePayTreatmentPlanInvoice = useCallback(
    (invoice: InvoiceListItem | null | undefined) => {
      handlePayInvoice(invoice);
    },
    [handlePayInvoice]
  );

  const clearAllFilters = useCallback(() => {
    setIsFilterChanging(true);
    setActiveFilters(() => {
      const next = new Set<VisitFilter>();
      props.onFiltersChange(
        buildFiltersFromSet(next, props.diagram.defaultDentistId)
      );

      return next;
    });
  }, [props.diagram.defaultDentistId, props.onFiltersChange]);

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
      const result = props.diagram.createVisit(options);

      const visible = isVisitVisibleUnderFilters(
        activeFilters,
        props.diagram.defaultDentistId,
        props.diagram.defaultDentistId
      );

      if (!visible) {
        showHiddenVisitToast();
      }

      return result;
    },
    [activeFilters, props.diagram, showHiddenVisitToast]
  );

  const handleCreateVisitInTreatmentPlan = useCallback(
    (treatmentPlanId: string) => {
      if (isOptimisticTreatmentPlanId(treatmentPlanId)) {
        return;
      }

      return handleCreateVisit({ treatmentPlanId });
    },
    [handleCreateVisit]
  );

  const handleCreateTreatmentPlanFromVisit = useCallback(
    async (visitId: string) => {
      const initialBaseVisit = diagramVisitsRef.current.find(
        (visit) => visit.id === visitId
      );
      if (!initialBaseVisit) return;
      if (creatingTreatmentPlanVisitIdsRef.current.has(visitId)) {
        return;
      }

      const creatingKeys = new Set([visitId]);
      creatingTreatmentPlanVisitIdsRef.current.add(visitId);

      const defaultPlanTitle = t(
        'teethDiagram.newTreatmentPlan',
        'New treatment plan'
      );
      const branchId = props.diagram.defaultBranchId;

      if (!branchId) {
        creatingTreatmentPlanVisitIdsRef.current.delete(visitId);
        toast.error(
          t(
            'teethDiagram.treatmentPlanVisitCreateFailed',
            "Treatment plan was created, but the new visit couldn't be added."
          )
        );

        return;
      }

      setCreatingTreatmentPlanVisitIds((prev) => {
        const next = new Set(prev);
        next.add(visitId);

        return next;
      });
      pendingTreatmentPlanCreateKeysRef.current = new Set(creatingKeys);

      try {
        const resolvedVisitId = await props.diagram.resolveVisitId(visitId);
        if (!resolvedVisitId) {
          toast.error(
            t(
              'teethDiagram.treatmentPlanVisitCreateFailed',
              "Treatment plan was created, but the new visit couldn't be added."
            )
          );
          clearCreatingTreatmentPlanVisitIds(creatingKeys);
          pendingTreatmentPlanCreateKeysRef.current = new Set();

          return;
        }

        if (resolvedVisitId !== visitId) {
          if (creatingTreatmentPlanVisitIdsRef.current.has(resolvedVisitId)) {
            clearCreatingTreatmentPlanVisitIds(creatingKeys);
            pendingTreatmentPlanCreateKeysRef.current = new Set();

            return;
          }

          creatingKeys.add(resolvedVisitId);
          creatingTreatmentPlanVisitIdsRef.current.add(resolvedVisitId);
          setCreatingTreatmentPlanVisitIds((prev) => {
            const next = new Set(prev);
            next.add(resolvedVisitId);

            return next;
          });
        }

        const baseVisit = diagramVisitsRef.current.find(
          (visit) => visit.id === resolvedVisitId
        ) ?? { ...initialBaseVisit, id: resolvedVisitId };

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

          clearCreatingTreatmentPlanVisitIds(creatingKeys);
          pendingTreatmentPlanCreateKeysRef.current = new Set();

          return;
        }

        const nowMs = Date.now();
        const additionalVisitSchedule = useVisits
          ? {
              scheduledAt: nowMs,
              endTime: nowMs + CREATED_TREATMENT_PLAN_VISIT_DURATION_MS,
              status: 'scheduled' as const
            }
          : {
              scheduledAt: null,
              endTime: null,
              status: 'draft' as const
            };
        await createTreatmentPlanMutation.mutateAsync({
          patientId: baseVisit.patientId,
          title: defaultPlanTitle,
          baseVisitId: resolvedVisitId,
          additionalVisit: {
            branchId,
            dentition: baseVisit.dentition,
            ...additionalVisitSchedule
          },
          optimisticContext: {
            baseVisit
          }
        });
      } catch (error) {
        toast.error(getErrorMessage(error));
        clearCreatingTreatmentPlanVisitIds(creatingKeys);
        pendingTreatmentPlanCreateKeysRef.current = new Set();
      }
    },
    [
      clearCreatingTreatmentPlanVisitIds,
      createTreatmentPlanMutation,
      handleCreateVisitInTreatmentPlan,
      props.diagram.defaultBranchId,
      props.diagram.resolveVisitId,
      t,
      useVisits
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
      props.diagram.deleteVisit(pendingDeleteVisit.id);
      setPendingDeleteVisit(null);
    }
  }, [pendingDeleteVisit, props.diagram]);

  const handleRequestDeleteTreatmentPlan = useCallback(
    (payload: PendingDeleteTreatmentPlan) => {
      if (
        payload.planId.startsWith('local-treatment-plan-') ||
        isOptimisticTreatmentPlanId(payload.planId)
      ) {
        return;
      }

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
          props.diagram.selectedVisitId &&
          snapshot.visitIds.includes(props.diagram.selectedVisitId)
        ) {
          props.diagram.selectVisit(null);
        }
      }
    });
  }, [deleteTreatmentPlanMutation, pendingDeleteTreatmentPlan, props.diagram]);

  const sortedVisits = useMemo(() => {
    return [...props.diagram.visits].sort(
      (a, b) => getVisitCreatedTimestamp(b) - getVisitCreatedTimestamp(a)
    );
  }, [props.diagram.visits]);

  useEffect(() => {
    treatmentPlanRenderIdByPlanIdRef.current.clear();
  }, [props.patientDetail.patientId]);

  const sidebarListItems = useMemo<SidebarListItem[]>(
    () =>
      buildSidebarListItems({
        sortedVisits,
        treatmentPlans: treatmentPlansQuery.data?.data ?? [],
        serverCreatedTreatmentPlans,
        patient: props.patientDetail.patient,
        treatmentPlanRenderIdByPlanIdRef,
        canViewInvoiceForVisits,
        t
      }),
    [
      canViewInvoiceForVisits,
      props.patientDetail.patient,
      serverCreatedTreatmentPlans,
      sortedVisits,
      t,
      treatmentPlansQuery.data?.data
    ]
  );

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
    if (!props.diagram.selectedVisitId) {
      previousSelectedVisitIdRef.current = null;
      previousSelectedTreatmentPlanIdRef.current = null;

      return;
    }

    const parentTreatmentPlanId =
      visitTreatmentPlanMap.get(props.diagram.selectedVisitId) ?? null;
    const didSelectionContextChange =
      previousSelectedVisitIdRef.current !== props.diagram.selectedVisitId ||
      previousSelectedTreatmentPlanIdRef.current !== parentTreatmentPlanId;

    previousSelectedVisitIdRef.current = props.diagram.selectedVisitId;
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
    collapsedTreatmentPlanIds,
    props.diagram.selectedVisitId,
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
    clearPatientTreatmentPlanHighlightId();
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
    if (props.diagram.selectedVisitId !== visitHighlightTargetId) {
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
  }, [props.diagram.selectedVisitId, sortedVisits, visitHighlightTargetId]);

  const preferredCreateDentistId = props.diagram.defaultDentistId;
  const canCreateVisit =
    permissions.isPermissionsReady &&
    visitsTreatmentPlansPermissions.canView &&
    !!preferredCreateDentistId &&
    visitsTreatmentPlansPermissions.canCreateEditForDentist(
      preferredCreateDentistId
    );
  const deleteTargetVisit = props.diagram.selectedVisit;
  const canDeleteVisit =
    !!deleteTargetVisit &&
    visitsTreatmentPlansPermissions.canDeleteVisitForDentist(
      deleteTargetVisit.dentistId
    );
  const canViewInvoiceForTreatmentPlan = useCallback(
    (item: Extract<SidebarListItem, { type: 'treatment-plan' }>): boolean =>
      item.canViewInvoice,
    []
  );
  const canPayInvoiceForVisit = useCallback(
    (visit: VisitResponse): boolean => canViewInvoiceForVisit(visit),
    [canViewInvoiceForVisit]
  );
  const canPayInvoiceForTreatmentPlan = useCallback(
    (item: Extract<SidebarListItem, { type: 'treatment-plan' }>): boolean =>
      item.canViewInvoice &&
      !isOptimisticInvoiceId(item.invoiceId) &&
      !isOptimisticTreatmentPlanId(item.plan.id),
    []
  );

  return {
    t,
    locale: i18n.language,
    diagram: props.diagram,
    isMobile,
    useDrawerMode,
    direction,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    handlePayInvoice,
    handlePayTreatmentPlanInvoice,
    handleGoToCalendar,
    handleGoToPatientInformation,
    sortedVisits,
    sidebarListItems,
    activeFilters,
    toggleFilter,
    currentDentistId: props.diagram.defaultDentistId,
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
    canCreateVisit,
    canCreateTreatmentPlanFromVisit: canCreateVisit,
    canDeleteVisit,
    canDeleteTreatmentPlan:
      visitsTreatmentPlansPermissions.canCreateEditAll ||
      visitsTreatmentPlansPermissions.canCreateEditOwn,
    canViewInvoiceForVisit,
    canViewInvoiceForTreatmentPlan,
    canPayInvoiceForVisit,
    canPayInvoiceForTreatmentPlan,
    highlightedVisitId,
    highlightedTreatmentPlanId
  };
}
