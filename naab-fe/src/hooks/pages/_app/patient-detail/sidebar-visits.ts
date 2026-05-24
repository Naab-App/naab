import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import type { TreatmentPlanListItem } from '@/lib/convex/data/treatment-plans';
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
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useDialogsStore } from '@/stores/dialogs/store';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { parseNumeric } from '@/utils/common/currency';
import {
  normalizeToothNumbers,
  normalizeTreatmentScope
} from '@/utils/common/treatment-scope';
import {
  clearPatientTreatmentPlanHighlightId,
  clearPatientVisitHighlightId,
  readPatientTreatmentPlanHighlightId,
  readPatientVisitHighlightId,
  subscribeToPatientTreatmentPlanHighlight,
  subscribeToPatientVisitHighlight
} from '@/utils/core/notifications/patient-visit-highlight';

type SidebarTreatmentPlanListItem = TreatmentPlanListItem & {
  sortCreatedAt?: string;
};

type VisitFilter = 'mine' | 'unpaid' | 'paid' | 'partial';

type SidebarListItem =
  | {
      type: 'visit';
      visit: VisitResponse;
      paymentInvoice: InvoiceListItem | null;
    }
  | {
      type: 'treatment-plan';
      plan: SidebarTreatmentPlanListItem;
      renderId: string;
      visits: VisitResponse[];
      totalPrice: number;
      invoiceId: string | null;
      invoiceStatus: string | null;
      invoicePaidAmount: number;
      paymentInvoice: InvoiceListItem | null;
      canViewInvoice: boolean;
    };

export type SidebarVisitsHook = ReturnType<typeof useSidebarVisits>;

interface SidebarVisitsPropsHook {
  diagram: TeethDiagramHook;
  patientDetail: PatientDetailHook;
  onFiltersChange: (filters: VisitListFilters) => void;
}

const VISIT_NOTIFICATION_HIGHLIGHT_MS = 2200;
const TREATMENT_PLAN_HIGHLIGHT_MS = 2200;
const CREATED_TREATMENT_PLAN_VISIT_DURATION_MS = 15 * 60 * 1000;
const VISITS_DRAWER_MODE_MAX_WIDTH_PX = 1450;

interface PendingDeleteTreatmentPlan {
  planId: string;
  title: string;
  invoicePaidAmount: number;
  visitIds: string[];
}

function getTimestamp(value: string | null | undefined): number {
  if (!value) {
    return 0;
  }

  const parsed = new Date(value).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

function getVisitCreatedTimestamp(visit: Pick<VisitResponse, 'createdAt'>) {
  return getTimestamp(visit.createdAt);
}

function getVisitStartTimestamp(
  visit: Pick<VisitResponse, 'scheduledAt' | 'createdAt'>
) {
  return getTimestamp(visit.scheduledAt) || getVisitCreatedTimestamp(visit);
}

function compareVisitsByStartTime(
  left: Pick<VisitResponse, 'scheduledAt' | 'createdAt'>,
  right: Pick<VisitResponse, 'scheduledAt' | 'createdAt'>
) {
  return (
    getVisitStartTimestamp(left) - getVisitStartTimestamp(right) ||
    getVisitCreatedTimestamp(left) - getVisitCreatedTimestamp(right)
  );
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
): SidebarTreatmentPlanListItem {
  return {
    id: planId,
    patientId: firstVisit.patientId,
    organizationId: firstVisit.organizationId,
    title,
    invoice: null,
    visits: [],
    sortCreatedAt: firstVisit.createdAt,
    createdAt: firstVisit.createdAt,
    updatedAt: firstVisit.updatedAt
  };
}

function pickPrimaryInvoiceFromPlanVisits(
  diagramVisitsInPlan: VisitResponse[]
): { invoiceId: string | null; invoiceStatus: string | null } {
  const sorted = [...diagramVisitsInPlan].sort(
    (a, b) => getVisitCreatedTimestamp(a) - getVisitCreatedTimestamp(b)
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

function isInvoiceBillableVisitStatus(
  status: VisitResponse['status']
): boolean {
  return status === 'scheduled' || status === 'completed';
}

function sumVisitInvoicePaidAmounts(visits: VisitResponse[]): number {
  const paidByInvoiceId = new Map<string, number>();

  for (const visit of visits) {
    if (!visit.invoiceId) {
      continue;
    }

    if (paidByInvoiceId.has(visit.invoiceId)) {
      continue;
    }

    paidByInvoiceId.set(visit.invoiceId, visit.invoicePaidAmount ?? 0);
  }

  return Array.from(paidByInvoiceId.values()).reduce(
    (sum, paid) => sum + paid,
    0
  );
}

function resolveInvoiceStatus(
  invoiceStatus: string | null | undefined,
  totalAmount: number,
  paidAmount: number
): InvoiceListItem['status'] {
  if (
    invoiceStatus === 'pending' ||
    invoiceStatus === 'partial' ||
    invoiceStatus === 'paid'
  ) {
    return invoiceStatus;
  }

  if (totalAmount > 0 && paidAmount >= totalAmount) {
    return 'paid';
  }

  if (paidAmount > 0) {
    return 'partial';
  }

  return 'pending';
}

function buildInvoicePatientSummary(
  patient: PatientDetailHook['patient'],
  fallbackPatientId: string
) {
  return {
    id: patient.id || fallbackPatientId,
    fullName: patient.fullName || patient.name || '-',
    address: patient.address ?? null,
    availableBalance: Math.max(parseNumeric(patient.availableBalance), 0)
  };
}

function buildInvoiceVisitSummary(visit: VisitResponse) {
  return {
    id: visit.id,
    dentistId: visit.dentistId,
    branchId: visit.branchId,
    branchName: null,
    title: visit.title ?? null,
    status: visit.status,
    scheduledAt: visit.scheduledAt ?? undefined,
    startTime: visit.scheduledAt,
    endTime: visit.endTime,
    totalPrice: String(visit.totalPrice),
    dentistName: visit.dentistName,
    isDentistArchived: visit.isDentistArchived,
    commissionRate: null,
    notes: visit.notes ?? null,
    createdAt: visit.createdAt,
    updatedAt: visit.updatedAt
  };
}

function mergeInvoiceToothNumberSets(
  left: readonly number[],
  right: readonly number[]
): number[] {
  return Array.from(new Set([...left, ...right])).sort((a, b) => a - b);
}

function buildInvoiceTreatmentRows(visits: VisitResponse[]) {
  const rows = new Map<
    string,
    {
      id: string;
      treatmentName: string;
      toothNumber: number;
      toothNumbers: number[];
      scope: ReturnType<typeof normalizeTreatmentScope>;
      effectivePrice: number;
      quantity: number;
      placements: Array<{
        scope: ReturnType<typeof normalizeTreatmentScope>;
        toothNumber: number;
        toothNumbers: number[];
      }>;
    }
  >();

  for (const visit of visits) {
    for (const treatment of visit.toothTreatments) {
      const key = treatment.treatmentId || treatment.id;
      const placement = {
        scope: normalizeTreatmentScope(treatment.scope),
        toothNumber: treatment.toothNumber,
        toothNumbers: normalizeToothNumbers(
          treatment.toothNumber,
          treatment.toothNumbers
        )
      };
      const existing = rows.get(key);
      if (existing) {
        existing.effectivePrice += parseNumeric(treatment.effectivePrice);
        existing.quantity += 1;
        existing.placements.push(placement);
        existing.toothNumbers = mergeInvoiceToothNumberSets(
          existing.toothNumbers,
          placement.toothNumbers
        );

        continue;
      }

      rows.set(key, {
        id: key,
        treatmentName: treatment.treatmentName,
        toothNumber: treatment.toothNumber,
        toothNumbers: [...placement.toothNumbers],
        scope: placement.scope,
        effectivePrice: parseNumeric(treatment.effectivePrice),
        quantity: 1,
        placements: [placement]
      });
    }
  }

  return Array.from(rows.values()).map((row) => ({
    ...row,
    effectivePrice: String(row.effectivePrice)
  }));
}

interface BuildSidebarPaymentInvoiceOptions {
  invoiceId: string | null | undefined;
  invoiceNumber?: string | null;
  invoiceStatus?: string | null;
  patient: PatientDetailHook['patient'];
  visits: VisitResponse[];
  totalAmount: number | string;
  paidAmount?: number | string | null;
  treatmentPlan?: { id: string; title: string | null } | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

function buildSidebarPaymentInvoice(
  options: BuildSidebarPaymentInvoiceOptions
): InvoiceListItem | null {
  const primaryVisit = options.visits[0];
  if (!options.invoiceId || !primaryVisit) {
    return null;
  }

  const totalAmount = Math.max(parseNumeric(options.totalAmount), 0);
  const paidAmount = Math.max(parseNumeric(options.paidAmount), 0);
  const balance = Math.max(0, totalAmount - paidAmount);
  const patient = buildInvoicePatientSummary(
    options.patient,
    primaryVisit.patientId
  );
  const visitSummaries = options.visits.map(buildInvoiceVisitSummary);
  const primaryVisitSummary = visitSummaries[0] ?? null;
  const isTreatmentPlanInvoice = !!options.treatmentPlan;
  const invoiceNumber = options.invoiceNumber?.trim() || '-';
  const createdAt = options.createdAt ?? primaryVisit.createdAt;
  const updatedAt = options.updatedAt ?? primaryVisit.updatedAt;
  const title =
    options.treatmentPlan?.title ??
    primaryVisit.title ??
    (isTreatmentPlanInvoice ? 'Treatment plan invoice' : 'Visit invoice');

  const invoice = {
    id: options.invoiceId,
    invoiceNumber,
    patientId: primaryVisit.patientId,
    dentistId: primaryVisit.dentistId,
    organizationId: primaryVisit.organizationId,
    visitId: isTreatmentPlanInvoice ? null : primaryVisit.id,
    treatmentPlanId: options.treatmentPlan?.id ?? null,
    title,
    totalAmount: String(totalAmount),
    paidAmount: String(paidAmount),
    balance: String(balance),
    status: resolveInvoiceStatus(
      options.invoiceStatus,
      totalAmount,
      paidAmount
    ),
    billingTargetType: isTreatmentPlanInvoice ? 'treatment_plan' : 'visit',
    patient,
    billingPatient: patient,
    familyHeadPatient: null,
    billingPatientOverrideId: null,
    branchName: null,
    visitDetails: primaryVisitSummary
      ? {
          id: primaryVisitSummary.id,
          title: primaryVisitSummary.title,
          dentistName: primaryVisitSummary.dentistName,
          branchName: primaryVisitSummary.branchName
        }
      : null,
    visit: primaryVisitSummary
      ? {
          id: primaryVisitSummary.id,
          title: primaryVisitSummary.title,
          dentistId: primaryVisit.dentistId,
          dentistName: primaryVisitSummary.dentistName,
          commissionRate: null,
          startTime: primaryVisitSummary.startTime,
          scheduledAt: primaryVisit.scheduledAt ?? null,
          branchName: primaryVisitSummary.branchName,
          notes: primaryVisit.notes ?? null
        }
      : null,
    treatmentPlan: options.treatmentPlan
      ? {
          id: options.treatmentPlan.id,
          title: options.treatmentPlan.title
        }
      : null,
    visits: visitSummaries,
    treatments: buildInvoiceTreatmentRows(options.visits),
    payments: [],
    totalDurationMinutes: 0,
    createdAt,
    updatedAt
  };

  return invoice as unknown as InvoiceListItem;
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

  const billableDiagramVisits = diagramVisits.filter((visit) =>
    isInvoiceBillableVisitStatus(visit.status)
  );
  const visitIds = new Set(billableDiagramVisits.map((visit) => visit.id));
  const sumFromPlanApi = plan.visits.reduce((sum, row) => {
    if (!visitIds.has(row.id)) {
      return sum;
    }

    if (!isInvoiceBillableVisitStatus(row.status)) {
      return sum;
    }

    return sum + parseNumeric(row.totalPrice);
  }, 0);

  if (sumFromPlanApi > 0) {
    return sumFromPlanApi;
  }

  const sumFromDiagramVisits = billableDiagramVisits.reduce(
    (sum, visit) => sum + parseNumeric(visit.totalPrice),
    0
  );

  if (sumFromDiagramVisits > 0) {
    return sumFromDiagramVisits;
  }

  return invoiceTotal ?? 0;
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

function getTreatmentPlanCreatedTimestamp(
  plan: SidebarTreatmentPlanListItem,
  visits: VisitResponse[]
): number {
  const sortCreatedAt = getTimestamp(plan.sortCreatedAt);
  if (sortCreatedAt > 0) {
    return sortCreatedAt;
  }

  return visits.reduce((oldestCreatedAt, visit) => {
    const visitCreatedAt = getVisitCreatedTimestamp(visit);

    if (visitCreatedAt === 0) {
      return oldestCreatedAt;
    }

    return oldestCreatedAt === 0
      ? visitCreatedAt
      : Math.min(oldestCreatedAt, visitCreatedAt);
  }, getTimestamp(plan.createdAt));
}

function getSidebarListItemCreatedTimestamp(item: SidebarListItem): number {
  if (item.type === 'visit') {
    return getVisitCreatedTimestamp(item.visit);
  }

  return getTreatmentPlanCreatedTimestamp(item.plan, item.visits);
}

export function useSidebarVisits(props: SidebarVisitsPropsHook) {
  const { t, i18n } = useTranslation();
  const { diagram, patientDetail, onFiltersChange } = props;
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
  const diagramVisitsRef = useRef(diagram.visits);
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
    patientDetail.patientId
      ? {
          patientId: patientDetail.patientId,
          limit: 100,
          sortBy: 'createdAt',
          sortOrder: 'desc'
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
          diagram.selectVisit(optimisticTreatmentPlan.optimisticVisitId);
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
          diagram.selectVisit(createdPlan.createdVisitId);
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
      onError: (error) => {
        toast.error(getErrorMessage(error));
      }
    });

  diagramVisitsRef.current = diagram.visits;

  useEffect(() => {
    skipNextTreatmentPlanAutoExpandRef.current =
      hasCollapsedTreatmentPlanIdsCache(patientDetail.patientId);
    setCollapsedTreatmentPlanIds(
      readCollapsedTreatmentPlanIds(patientDetail.patientId)
    );
    setServerCreatedTreatmentPlans([]);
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
      const branchId = diagram.defaultBranchId;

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
        const resolvedVisitId = await diagram.resolveVisitId(visitId);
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
      diagram.defaultBranchId,
      diagram.resolveVisitId,
      handleCreateVisitInTreatmentPlan,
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
      diagram.deleteVisit(pendingDeleteVisit.id);
      setPendingDeleteVisit(null);
    }
  }, [diagram, pendingDeleteVisit]);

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
      (a, b) => getVisitCreatedTimestamp(b) - getVisitCreatedTimestamp(a)
    );
  }, [diagram.visits]);

  useEffect(() => {
    treatmentPlanRenderIdByPlanIdRef.current.clear();
  }, [patientDetail.patientId]);

  const sidebarListItems = useMemo<SidebarListItem[]>(() => {
    const treatmentPlanById = new Map(
      (treatmentPlansQuery.data?.data ?? []).map((plan) => [plan.id, plan])
    );

    for (const plan of serverCreatedTreatmentPlans) {
      if (!treatmentPlanById.has(plan.id)) {
        treatmentPlanById.set(plan.id, plan);
      }
    }

    const standaloneItems: SidebarListItem[] = [];
    const groupedVisits = new Map<string, VisitResponse[]>();

    for (const visit of sortedVisits) {
      const treatmentPlanId = visit.treatmentPlanId;

      if (!treatmentPlanId) {
        standaloneItems.push({
          type: 'visit',
          visit,
          paymentInvoice: buildSidebarPaymentInvoice({
            invoiceId: visit.invoiceId,
            invoiceStatus: visit.invoiceStatus,
            patient: patientDetail.patient,
            visits: [visit],
            totalAmount: visit.totalPrice,
            paidAmount: visit.invoicePaidAmount,
            createdAt: visit.createdAt,
            updatedAt: visit.updatedAt
          })
        });
        continue;
      }

      const existingVisits = groupedVisits.get(treatmentPlanId) ?? [];
      existingVisits.push(visit);
      groupedVisits.set(treatmentPlanId, existingVisits);
    }

    const treatmentPlanItems = Array.from(groupedVisits.entries()).map(
      ([planId, visits]) => {
        const sortedPlanVisits = [...visits].sort(compareVisitsByStartTime);
        const fallbackSeedVisit =
          [...visits].sort(
            (a, b) => getVisitCreatedTimestamp(a) - getVisitCreatedTimestamp(b)
          )[0] ?? sortedPlanVisits[0];
        const renderId =
          treatmentPlanRenderIdByPlanIdRef.current.get(planId) ?? planId;
        const fallbackTitle = isOptimisticTreatmentPlanId(planId)
          ? t('teethDiagram.newTreatmentPlan', 'New treatment plan')
          : t('teethDiagram.fallbackTreatmentPlanTitle', 'Treatment plan');
        const resolvedPlan =
          treatmentPlanById.get(planId) ??
          createFallbackTreatmentPlan(planId, fallbackSeedVisit, fallbackTitle);

        const planInvoice = resolveTreatmentPlanSidebarInvoice(
          resolvedPlan,
          sortedPlanVisits
        );
        const canViewInvoice = canViewInvoiceForVisits(sortedPlanVisits);

        const totalPrice = getTreatmentPlanSidebarTotalPrice(
          resolvedPlan,
          sortedPlanVisits
        );
        const paymentInvoice = buildSidebarPaymentInvoice({
          invoiceId: planInvoice.invoiceId,
          invoiceNumber: resolvedPlan.invoice?.invoiceNumber ?? null,
          invoiceStatus: planInvoice.invoiceStatus,
          patient: patientDetail.patient,
          visits: sortedPlanVisits,
          totalAmount: totalPrice,
          paidAmount: planInvoice.invoicePaidAmount,
          treatmentPlan: {
            id: resolvedPlan.id,
            title: resolvedPlan.title ?? null
          },
          createdAt: resolvedPlan.invoice?.createdAt ?? resolvedPlan.createdAt,
          updatedAt: resolvedPlan.invoice?.updatedAt ?? resolvedPlan.updatedAt
        });

        return {
          type: 'treatment-plan' as const,
          plan: resolvedPlan,
          renderId,
          visits: sortedPlanVisits,
          totalPrice,
          invoiceId: planInvoice.invoiceId,
          invoiceStatus: planInvoice.invoiceStatus,
          invoicePaidAmount: planInvoice.invoicePaidAmount,
          paymentInvoice,
          canViewInvoice
        };
      }
    );

    return [...standaloneItems, ...treatmentPlanItems].sort(
      (a, b) =>
        getSidebarListItemCreatedTimestamp(b) -
        getSidebarListItemCreatedTimestamp(a)
    );
  }, [
    canViewInvoiceForVisits,
    patientDetail.patient,
    serverCreatedTreatmentPlans,
    sortedVisits,
    t,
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

  const preferredCreateDentistId = diagram.defaultDentistId;
  const canCreateVisit =
    permissions.isPermissionsReady &&
    visitsTreatmentPlansPermissions.canView &&
    !!preferredCreateDentistId &&
    visitsTreatmentPlansPermissions.canCreateEditForDentist(
      preferredCreateDentistId
    );
  const deleteTargetVisit = diagram.selectedVisit;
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
    diagram,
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
