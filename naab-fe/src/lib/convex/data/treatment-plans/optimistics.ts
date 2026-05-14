import { api as convexApi } from '@/lib/convex/api';
import {
  createOptimisticId,
  isOptimisticId,
  restoreQueryCacheSnapshots,
  takeConvexQuerySnapshotsForFunctionNames
} from '@/lib/convex/cache-updates';
import {
  createOptimisticInvoiceId,
  isOptimisticInvoiceId
} from '@/lib/convex/data/invoices/optimistics';
import { removeTreatmentPlanFromCache } from '@/lib/convex/data/treatment-plans/cache-updates';
import type {
  CreateTreatmentPlanMutationVariables,
  CreateTreatmentPlanResponse
} from '@/lib/convex/data/treatment-plans/types';
import {
  collectCachedVisitIdsForTreatmentPlan,
  getVisitFromCache,
  removeDashboardTodayVisitFromCache,
  removeVisitFromCache,
  syncVisitResponseToCache
} from '@/lib/convex/data/visits/cache-updates';
import {
  OPTIMISTIC_VISIT_ID_PREFIX,
  replaceOptimisticVisitInCache
} from '@/lib/convex/data/visits/optimistics';
import type { VisitResponse } from '@/lib/convex/data/visits/types';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const OPTIMISTIC_TREATMENT_PLAN_ID_PREFIX = 'optimistic-treatment-plan:';
const VISIT_LIST_QUERY_NAME = getFunctionName(convexApi.visits.listDetailed);
const VISIT_DETAIL_QUERY_NAME = getFunctionName(convexApi.visits.getDetailed);
const TREATMENT_PLAN_LIST_QUERY_NAME = getFunctionName(
  convexApi.treatmentPlans.listDetailed
);
const TREATMENT_PLAN_DETAIL_QUERY_NAME = getFunctionName(
  convexApi.treatmentPlans.getDetailed
);
const VISIT_SNAPSHOT_QUERY_NAMES = new Set([
  VISIT_LIST_QUERY_NAME,
  VISIT_DETAIL_QUERY_NAME
]);
const TREATMENT_PLAN_SNAPSHOT_QUERY_NAMES = new Set([
  TREATMENT_PLAN_LIST_QUERY_NAME,
  TREATMENT_PLAN_DETAIL_QUERY_NAME
]);

export interface OptimisticTreatmentPlanCreateSnapshot {
  optimisticTreatmentPlanId: string | null;
  optimisticInvoiceId: string | null;
  optimisticVisitId: string | null;
  baseVisitId: string | null;
  baseVisit: VisitResponse | null;
  optimisticVisit: VisitResponse | null;
  rollback: () => void;
}

export interface OptimisticTreatmentPlanDeleteSnapshot {
  visitIds: string[];
  rollback: () => void;
}

function createOptimisticTreatmentPlanId(): string {
  return createOptimisticId(OPTIMISTIC_TREATMENT_PLAN_ID_PREFIX);
}

export function isOptimisticTreatmentPlanId(treatmentPlanId: string): boolean {
  return isOptimisticId(treatmentPlanId, OPTIMISTIC_TREATMENT_PLAN_ID_PREFIX);
}

function createOptimisticTreatmentPlanVisitId(): string {
  return createOptimisticId(`${OPTIMISTIC_VISIT_ID_PREFIX}treatment-plan:`);
}

function createNoopSnapshot(): OptimisticTreatmentPlanCreateSnapshot {
  return {
    optimisticTreatmentPlanId: null,
    optimisticInvoiceId: null,
    optimisticVisitId: null,
    baseVisitId: null,
    baseVisit: null,
    optimisticVisit: null,
    rollback: () => undefined
  };
}

function toIsoTimestamp(value: number | null | undefined): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }

  return new Date(value).toISOString();
}

function parseAmount(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const parsed = typeof value === 'number' ? value : Number.parseFloat(value);

  return Number.isFinite(parsed) ? parsed : null;
}

function applyCreatedTreatmentPlanInvoice(
  visit: VisitResponse,
  data: CreateTreatmentPlanResponse
): VisitResponse {
  if (!data.invoice) {
    if (isOptimisticInvoiceId(visit.invoiceId)) {
      return {
        ...visit,
        invoiceId: null,
        invoiceStatus: null,
        invoicePaidAmount: null
      };
    }

    return visit;
  }

  return {
    ...visit,
    invoiceId: data.invoice.id,
    invoiceStatus: data.invoice.status,
    invoicePaidAmount: parseAmount(data.invoice.paidAmount)
  };
}

function applyCreatedTreatmentPlanVisitSummary(
  visit: VisitResponse,
  visitId: string,
  treatmentPlanId: string,
  data: CreateTreatmentPlanResponse
): VisitResponse {
  const summary = data.visits.find((item) => item.id === visitId);
  const scheduledAt =
    summary?.scheduledAt ?? summary?.startTime ?? visit.scheduledAt;
  const totalPrice = parseAmount(summary?.totalPrice);

  return applyCreatedTreatmentPlanInvoice(
    {
      ...visit,
      id: visitId,
      treatmentPlanId,
      title: summary?.title ?? visit.title,
      status: summary?.status ?? visit.status,
      scheduledAt,
      endTime: summary?.endTime ?? visit.endTime,
      totalPrice: totalPrice ?? visit.totalPrice,
      dentistName: summary?.dentistName ?? visit.dentistName,
      isDentistArchived: summary?.isDentistArchived ?? visit.isDentistArchived,
      notes: summary?.notes ?? visit.notes,
      createdAt: summary?.createdAt ?? visit.createdAt,
      updatedAt: summary?.updatedAt ?? data.updatedAt,
      isOptimistic: undefined
    },
    data
  );
}

function buildOptimisticAdditionalVisit(
  body: CreateTreatmentPlanMutationVariables,
  baseVisit: VisitResponse,
  optimisticTreatmentPlanId: string,
  optimisticInvoiceId: string,
  optimisticVisitId: string,
  nowIso: string
): VisitResponse | null {
  if (!body.additionalVisit) {
    return null;
  }

  const scheduledAt = toIsoTimestamp(body.additionalVisit.scheduledAt);
  const endTime = toIsoTimestamp(body.additionalVisit.endTime);

  return {
    id: optimisticVisitId,
    patientId: body.patientId,
    patientName: baseVisit.patientName,
    dentistId: body.dentistId ?? baseVisit.dentistId,
    branchId: body.additionalVisit.branchId,
    treatmentPlanId: optimisticTreatmentPlanId,
    organizationId: baseVisit.organizationId,
    title: body.additionalVisit.title ?? null,
    notes: body.additionalVisit.notes ?? null,
    treatmentPriceOverrides: {},
    dentition: body.additionalVisit.dentition ?? baseVisit.dentition,
    status: scheduledAt ? 'scheduled' : 'draft',
    scheduledAt,
    endTime,
    checkedInAt: null,
    completedAt: null,
    patientArrived: false,
    patientArrivedAt: null,
    lateByMinutes: null,
    cancellationReason: null,
    totalPrice: 0,
    dentistName: baseVisit.dentistName,
    isDentistArchived: baseVisit.isDentistArchived,
    toothTreatments: [],
    stockItems: [],
    invoiceId: optimisticInvoiceId,
    invoiceStatus: baseVisit.invoiceStatus ?? 'pending',
    invoicePaidAmount: baseVisit.invoicePaidAmount ?? 0,
    createdAt: nowIso,
    updatedAt: nowIso,
    isOptimistic: true
  };
}

export function applyOptimisticTreatmentPlanCreate(
  queryClient: QueryClient,
  body: CreateTreatmentPlanMutationVariables
): OptimisticTreatmentPlanCreateSnapshot {
  if (!body.baseVisitId) {
    return createNoopSnapshot();
  }

  const baseVisit = getVisitFromCache(queryClient, body.baseVisitId);
  if (!baseVisit) {
    return createNoopSnapshot();
  }

  const snapshots = takeConvexQuerySnapshotsForFunctionNames(
    queryClient,
    VISIT_SNAPSHOT_QUERY_NAMES
  );
  const optimisticTreatmentPlanId = createOptimisticTreatmentPlanId();
  const optimisticInvoiceId =
    baseVisit.invoiceId ?? createOptimisticInvoiceId();
  const optimisticVisitId = body.additionalVisit
    ? createOptimisticTreatmentPlanVisitId()
    : null;
  const nowIso = new Date().toISOString();
  const optimisticVisit = optimisticVisitId
    ? buildOptimisticAdditionalVisit(
        body,
        baseVisit,
        optimisticTreatmentPlanId,
        optimisticInvoiceId,
        optimisticVisitId,
        nowIso
      )
    : null;

  syncVisitResponseToCache(queryClient, {
    ...baseVisit,
    treatmentPlanId: optimisticTreatmentPlanId,
    invoiceId: optimisticInvoiceId,
    invoiceStatus: baseVisit.invoiceStatus ?? 'pending',
    invoicePaidAmount: baseVisit.invoicePaidAmount ?? 0,
    updatedAt: nowIso
  });
  if (optimisticVisit) {
    syncVisitResponseToCache(queryClient, optimisticVisit);
  }

  return {
    optimisticTreatmentPlanId,
    optimisticInvoiceId,
    optimisticVisitId,
    baseVisitId: baseVisit.id,
    baseVisit,
    optimisticVisit,
    rollback: () => restoreQueryCacheSnapshots(queryClient, snapshots)
  };
}

export function replaceOptimisticTreatmentPlanCreate(
  queryClient: QueryClient,
  snapshot: OptimisticTreatmentPlanCreateSnapshot,
  data: CreateTreatmentPlanResponse
): void {
  if (
    !snapshot.optimisticTreatmentPlanId ||
    !snapshot.baseVisitId ||
    !snapshot.baseVisit
  ) {
    return;
  }

  const realTreatmentPlanId = data.id;
  const cachedBaseVisit =
    getVisitFromCache(queryClient, snapshot.baseVisitId) ?? snapshot.baseVisit;

  syncVisitResponseToCache(
    queryClient,
    applyCreatedTreatmentPlanVisitSummary(
      cachedBaseVisit,
      snapshot.baseVisitId,
      realTreatmentPlanId,
      data
    )
  );

  if (!snapshot.optimisticVisitId || !snapshot.optimisticVisit) {
    return;
  }

  const createdVisitId = data.createdVisitId;
  if (!createdVisitId) {
    removeVisitFromCache(queryClient, snapshot.optimisticVisitId);

    return;
  }

  const cachedOptimisticVisit =
    getVisitFromCache(queryClient, snapshot.optimisticVisitId) ??
    snapshot.optimisticVisit;

  replaceOptimisticVisitInCache(
    queryClient,
    snapshot.optimisticVisitId,
    applyCreatedTreatmentPlanVisitSummary(
      cachedOptimisticVisit,
      createdVisitId,
      realTreatmentPlanId,
      data
    )
  );
}

export function applyOptimisticTreatmentPlanDelete(
  queryClient: QueryClient,
  treatmentPlanId: string
): OptimisticTreatmentPlanDeleteSnapshot {
  const snapshots = [
    ...takeConvexQuerySnapshotsForFunctionNames(
      queryClient,
      TREATMENT_PLAN_SNAPSHOT_QUERY_NAMES
    ),
    ...takeConvexQuerySnapshotsForFunctionNames(
      queryClient,
      VISIT_SNAPSHOT_QUERY_NAMES
    )
  ];
  const visitIds = collectCachedVisitIdsForTreatmentPlan(
    queryClient,
    treatmentPlanId
  );

  removeTreatmentPlanFromCache(queryClient, treatmentPlanId);

  for (const visitId of visitIds) {
    removeVisitFromCache(queryClient, visitId);
    removeDashboardTodayVisitFromCache(queryClient, visitId);
  }

  return {
    visitIds,
    rollback: () => restoreQueryCacheSnapshots(queryClient, snapshots)
  };
}
