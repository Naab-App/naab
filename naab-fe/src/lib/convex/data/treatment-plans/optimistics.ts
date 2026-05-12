import { api as convexApi } from '@/lib/convex/api';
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
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const CONVEX_QUERY = 'convexQuery';
const OPTIMISTIC_TREATMENT_PLAN_ID_PREFIX = 'optimistic-treatment-plan:';
const VISIT_LIST_QUERY_NAME = getFunctionName(convexApi.visits.listDetailed);
const VISIT_DETAIL_QUERY_NAME = getFunctionName(convexApi.visits.getDetailed);
const TREATMENT_PLAN_LIST_QUERY_NAME = getFunctionName(
  convexApi.treatmentPlans.listDetailed
);
const TREATMENT_PLAN_DETAIL_QUERY_NAME = getFunctionName(
  convexApi.treatmentPlans.getDetailed
);

interface QueryCacheSnapshot {
  queryKey: QueryKey;
  data: unknown;
}

export interface OptimisticTreatmentPlanCreateSnapshot {
  optimisticTreatmentPlanId: string | null;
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

let optimisticTreatmentPlanSequence = 0;
let optimisticTreatmentPlanVisitSequence = 0;

function createOptimisticTreatmentPlanId(): string {
  optimisticTreatmentPlanSequence += 1;

  return `${OPTIMISTIC_TREATMENT_PLAN_ID_PREFIX}${Date.now()}:${optimisticTreatmentPlanSequence}`;
}

export function isOptimisticTreatmentPlanId(treatmentPlanId: string): boolean {
  return treatmentPlanId.startsWith(OPTIMISTIC_TREATMENT_PLAN_ID_PREFIX);
}

function createOptimisticTreatmentPlanVisitId(): string {
  optimisticTreatmentPlanVisitSequence += 1;

  return `${OPTIMISTIC_VISIT_ID_PREFIX}treatment-plan:${Date.now()}:${optimisticTreatmentPlanVisitSequence}`;
}

function createNoopSnapshot(): OptimisticTreatmentPlanCreateSnapshot {
  return {
    optimisticTreatmentPlanId: null,
    optimisticVisitId: null,
    baseVisitId: null,
    baseVisit: null,
    optimisticVisit: null,
    rollback: () => undefined
  };
}

function takeVisitSnapshots(queryClient: QueryClient): QueryCacheSnapshot[] {
  return queryClient
    .getQueryCache()
    .findAll({
      predicate: (query) =>
        query.queryKey[0] === CONVEX_QUERY &&
        (query.queryKey[1] === VISIT_LIST_QUERY_NAME ||
          query.queryKey[1] === VISIT_DETAIL_QUERY_NAME)
    })
    .map((query) => ({
      queryKey: query.queryKey,
      data: queryClient.getQueryData(query.queryKey)
    }));
}

function takeTreatmentPlanSnapshots(
  queryClient: QueryClient
): QueryCacheSnapshot[] {
  return queryClient
    .getQueryCache()
    .findAll({
      predicate: (query) =>
        query.queryKey[0] === CONVEX_QUERY &&
        (query.queryKey[1] === TREATMENT_PLAN_LIST_QUERY_NAME ||
          query.queryKey[1] === TREATMENT_PLAN_DETAIL_QUERY_NAME)
    })
    .map((query) => ({
      queryKey: query.queryKey,
      data: queryClient.getQueryData(query.queryKey)
    }));
}

function restoreSnapshots(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[]
): void {
  for (const snapshot of snapshots.reverse()) {
    queryClient.setQueryData(snapshot.queryKey, snapshot.data);
  }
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
    invoiceId: baseVisit.invoiceId,
    invoiceStatus: baseVisit.invoiceStatus,
    invoicePaidAmount: baseVisit.invoicePaidAmount,
    createdAt: nowIso,
    updatedAt: nowIso,
    isOptimistic: true
  };
}

export function applyOptimisticTreatmentPlanCreate(
  queryClient: QueryClient,
  body: CreateTreatmentPlanMutationVariables
): OptimisticTreatmentPlanCreateSnapshot {
  if (!body.baseVisitId || !body.additionalVisit) {
    return createNoopSnapshot();
  }

  const baseVisit = getVisitFromCache(queryClient, body.baseVisitId);
  if (!baseVisit) {
    return createNoopSnapshot();
  }

  const snapshots = takeVisitSnapshots(queryClient);
  const optimisticTreatmentPlanId = createOptimisticTreatmentPlanId();
  const optimisticVisitId = createOptimisticTreatmentPlanVisitId();
  const nowIso = new Date().toISOString();
  const optimisticVisit = buildOptimisticAdditionalVisit(
    body,
    baseVisit,
    optimisticTreatmentPlanId,
    optimisticVisitId,
    nowIso
  );

  if (!optimisticVisit) {
    return createNoopSnapshot();
  }

  syncVisitResponseToCache(queryClient, {
    ...baseVisit,
    treatmentPlanId: optimisticTreatmentPlanId,
    updatedAt: nowIso
  });
  syncVisitResponseToCache(queryClient, optimisticVisit);

  return {
    optimisticTreatmentPlanId,
    optimisticVisitId,
    baseVisitId: baseVisit.id,
    baseVisit,
    optimisticVisit,
    rollback: () => restoreSnapshots(queryClient, snapshots)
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
    ...takeTreatmentPlanSnapshots(queryClient),
    ...takeVisitSnapshots(queryClient)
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
    rollback: () => restoreSnapshots(queryClient, snapshots)
  };
}
