import { api as convexApi } from '@/lib/convex/api';
import {
  applyOptimisticInvoiceDelete,
  collectBillingSnapshotsForVisit,
  createOptimisticInvoiceId,
  isOptimisticInvoiceId,
  syncCrossEntityBillingFromVisits,
  takeCrossEntityBillingCacheSnapshots,
  upsertOptimisticInvoiceCachesForTreatmentPlan
} from '@/lib/convex/data/invoices/optimistics';
import { queries as treatmentPlanQueries } from '@/lib/convex/data/treatment-plans/queries';
import type {
  CreateTreatmentPlanMutationVariables,
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  TreatmentPlanListItem,
  TreatmentPlanResponse,
  TreatmentPlansListResponse,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from '@/lib/convex/data/treatment-plans/types';
import {
  OPTIMISTIC_VISIT_ID_PREFIX,
  collectCachedVisitIdsForTreatmentPlan,
  getVisitFromCache,
  removeDashboardTodayVisitFromCache,
  removeVisitFromCache,
  replaceOptimisticVisitInCache,
  syncVisitResponseToCache
} from '@/lib/convex/data/visits/optimistics';
import type {
  VisitListResponse,
  VisitResponse
} from '@/lib/convex/data/visits/types';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import {
  type OptimisticCacheRollback,
  createOptimisticId,
  createOptimisticMutationSnapshot,
  isOptimisticId,
  restoreQueryCacheSnapshots,
  takeConvexQuerySnapshotsForFunctionNames,
  updateMatchingConvexQueryData
} from '@/lib/convex/optimistics';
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

interface OptimisticTreatmentPlanDeleteSnapshot {
  visitIds: string[];
  rollback: () => void;
}

interface OptimisticTreatmentPlanUpdateSnapshot {
  rollback: () => void;
}

type TreatmentPlanVisitSummary = TreatmentPlanListItem['visits'][number];

export function toTreatmentPlanVisitSummary(
  visit: VisitResponse
): TreatmentPlanVisitSummary {
  return {
    id: visit.id,
    dentistId: visit.dentistId,
    branchId: visit.branchId,
    branchName: null,
    title: visit.title,
    status: visit.status,
    scheduledAt: visit.scheduledAt ?? undefined,
    startTime: visit.scheduledAt,
    endTime: visit.endTime,
    totalPrice: String(visit.totalPrice),
    dentistName: visit.dentistName,
    isDentistArchived: visit.isDentistArchived,
    commissionRate: null,
    notes: visit.notes,
    createdAt: visit.createdAt,
    updatedAt: visit.updatedAt
  };
}

function collectCachedVisitsForTreatmentPlan(
  queryClient: QueryClient,
  treatmentPlanId: string
): VisitResponse[] {
  const byId = new Map<string, VisitResponse>();

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      query.queryKey[0] === 'convexQuery' &&
      (query.queryKey[1] === VISIT_LIST_QUERY_NAME ||
        query.queryKey[1] === VISIT_DETAIL_QUERY_NAME)
  });

  for (const query of queries) {
    if (query.queryKey[1] === VISIT_LIST_QUERY_NAME) {
      const list = queryClient.getQueryData<VisitListResponse>(query.queryKey);
      for (const visit of list?.data ?? []) {
        if (visit.treatmentPlanId === treatmentPlanId) {
          byId.set(visit.id, visit);
        }
      }
      continue;
    }

    const visit = queryClient.getQueryData<VisitResponse>(query.queryKey);
    if (visit?.treatmentPlanId === treatmentPlanId) {
      byId.set(visit.id, visit);
    }
  }

  const plan = getCachedTreatmentPlan(queryClient, treatmentPlanId);
  for (const summary of plan?.visits ?? []) {
    if (byId.has(summary.id)) {
      continue;
    }
    const cachedVisit = getVisitFromCache(queryClient, summary.id);
    if (cachedVisit?.treatmentPlanId === treatmentPlanId) {
      byId.set(cachedVisit.id, cachedVisit);
    }
  }

  return Array.from(byId.values());
}

export function syncTreatmentPlanVisitsFromCache(
  queryClient: QueryClient,
  treatmentPlanId: string
): void {
  const cachedPlan = getCachedTreatmentPlan(queryClient, treatmentPlanId);
  if (!cachedPlan) {
    return;
  }

  const visitSummaries = collectCachedVisitsForTreatmentPlan(
    queryClient,
    treatmentPlanId
  ).map(toTreatmentPlanVisitSummary);

  const nextPlan: TreatmentPlanListItem = {
    ...cachedPlan,
    visits: visitSummaries,
    updatedAt: new Date().toISOString()
  };

  syncTreatmentPlanListItemToCache(queryClient, nextPlan);
}

export function removeVisitFromTreatmentPlanCache(
  queryClient: QueryClient,
  treatmentPlanId: string,
  visitId: string
): void {
  const cachedPlan = getCachedTreatmentPlan(queryClient, treatmentPlanId);
  if (!cachedPlan) {
    return;
  }

  if (!cachedPlan.visits.some((item) => item.id === visitId)) {
    return;
  }

  const nextPlan: TreatmentPlanListItem = {
    ...cachedPlan,
    visits: cachedPlan.visits.filter((item) => item.id !== visitId),
    updatedAt: new Date().toISOString()
  };

  syncTreatmentPlanListItemToCache(queryClient, nextPlan);
}

export function syncTreatmentPlansForVisit(
  queryClient: QueryClient,
  visit: VisitResponse
): void {
  if (!visit.treatmentPlanId) {
    return;
  }

  syncTreatmentPlanVisitsFromCache(queryClient, visit.treatmentPlanId);
}

function applyTreatmentPlanPatch(
  current: TreatmentPlanListItem,
  body: UpdateTreatmentPlanRequest
): TreatmentPlanListItem {
  const nextVisits =
    body.dentistId !== undefined
      ? current.visits.map((visit) => ({
          ...visit,
          dentistId: body.dentistId ?? visit.dentistId
        }))
      : current.visits;

  return {
    ...current,
    title: body.title === undefined ? current.title : (body.title ?? ''),
    visits: nextVisits,
    updatedAt: new Date().toISOString()
  };
}

function getCachedTreatmentPlan(
  queryClient: QueryClient,
  treatmentPlanId: string
): TreatmentPlanListItem | null {
  const detailQueryKey = getTreatmentPlanDetailQueryKey(treatmentPlanId);
  if (detailQueryKey) {
    const detail =
      queryClient.getQueryData<TreatmentPlanResponse>(detailQueryKey);
    if (detail) {
      return detail;
    }
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      query.queryKey[0] === 'convexQuery' &&
      query.queryKey[1] === TREATMENT_PLAN_LIST_QUERY_NAME
  });

  for (const query of queries) {
    const list = queryClient.getQueryData<TreatmentPlansListResponse>(
      query.queryKey
    );
    const plan = list?.data.find((item) => item.id === treatmentPlanId);
    if (plan) {
      return plan;
    }
  }

  return null;
}

function createNoopTreatmentPlanUpdateSnapshot(): OptimisticTreatmentPlanUpdateSnapshot {
  return {
    rollback: () => undefined
  };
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

function toTreatmentPlanListItem(
  data: CreateTreatmentPlanResponse
): TreatmentPlanListItem {
  return {
    id: data.id,
    patientId: data.patientId,
    organizationId: data.organizationId,
    title: data.title,
    sortCreatedAt: data.sortCreatedAt,
    invoice: data.invoice,
    visits: data.visits,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt
  };
}

function buildOptimisticTreatmentPlanListItem(
  body: CreateTreatmentPlanMutationVariables,
  optimisticTreatmentPlanId: string,
  optimisticInvoiceId: string,
  baseVisit: VisitResponse,
  nowIso: string,
  optimisticVisit: VisitResponse | null = null
): TreatmentPlanListItem {
  const linkedBaseVisit: VisitResponse = {
    ...baseVisit,
    treatmentPlanId: optimisticTreatmentPlanId,
    invoiceId: optimisticInvoiceId,
    invoiceStatus: baseVisit.invoiceStatus ?? 'pending',
    invoicePaidAmount: baseVisit.invoicePaidAmount ?? 0,
    updatedAt: nowIso
  };
  const visits = optimisticVisit
    ? [
        toTreatmentPlanVisitSummary(linkedBaseVisit),
        toTreatmentPlanVisitSummary(optimisticVisit)
      ]
    : [toTreatmentPlanVisitSummary(linkedBaseVisit)];

  return {
    id: optimisticTreatmentPlanId,
    patientId: body.patientId,
    organizationId: baseVisit.organizationId,
    title: body.title ?? '',
    sortCreatedAt: baseVisit.createdAt,
    invoice: {
      id: optimisticInvoiceId,
      invoiceNumber: '-',
      totalAmount: String(baseVisit.totalPrice),
      paidAmount: String(baseVisit.invoicePaidAmount ?? 0),
      balance: String(baseVisit.totalPrice),
      status: baseVisit.invoiceStatus ?? 'pending',
      createdAt: baseVisit.createdAt,
      updatedAt: nowIso
    },
    visits,
    createdAt: nowIso,
    updatedAt: nowIso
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

function resolveBaseVisitForTreatmentPlanCreate(
  queryClient: QueryClient,
  body: CreateTreatmentPlanMutationVariables
): VisitResponse | null {
  if (body.optimisticContext?.baseVisit) {
    return body.optimisticContext.baseVisit;
  }

  if (!body.baseVisitId) {
    return null;
  }

  return getVisitFromCache(queryClient, body.baseVisitId);
}

function buildOptimisticTreatmentPlanWithoutBaseVisit(
  body: CreateTreatmentPlanMutationVariables,
  optimisticTreatmentPlanId: string,
  optimisticInvoiceId: string,
  nowIso: string
): TreatmentPlanListItem {
  return {
    id: optimisticTreatmentPlanId,
    patientId: body.patientId,
    organizationId: body.optimisticContext?.organizationId ?? '',
    title: body.title ?? '',
    sortCreatedAt: nowIso,
    invoice: {
      id: optimisticInvoiceId,
      invoiceNumber: '-',
      totalAmount: '0',
      paidAmount: '0',
      balance: '0',
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso
    },
    visits: [],
    createdAt: nowIso,
    updatedAt: nowIso
  };
}

export function applyOptimisticTreatmentPlanCreate(
  queryClient: QueryClient,
  body: CreateTreatmentPlanMutationVariables
): OptimisticTreatmentPlanCreateSnapshot {
  if (!body.baseVisitId) {
    const snapshots = [
      ...takeCrossEntityBillingCacheSnapshots(queryClient),
      ...takeConvexQuerySnapshotsForFunctionNames(
        queryClient,
        TREATMENT_PLAN_SNAPSHOT_QUERY_NAMES
      )
    ];
    const optimisticTreatmentPlanId = createOptimisticTreatmentPlanId();
    const optimisticInvoiceId = createOptimisticInvoiceId();
    const nowIso = new Date().toISOString();
    const optimisticPlan = buildOptimisticTreatmentPlanWithoutBaseVisit(
      body,
      optimisticTreatmentPlanId,
      optimisticInvoiceId,
      nowIso
    );
    syncTreatmentPlanListItemToCache(queryClient, optimisticPlan);
    upsertOptimisticInvoiceCachesForTreatmentPlan(queryClient, optimisticPlan);

    return {
      optimisticTreatmentPlanId,
      optimisticInvoiceId,
      optimisticVisitId: null,
      baseVisitId: null,
      baseVisit: null,
      optimisticVisit: null,
      rollback: () => restoreQueryCacheSnapshots(queryClient, snapshots)
    };
  }

  const baseVisit = resolveBaseVisitForTreatmentPlanCreate(queryClient, body);
  if (!baseVisit) {
    return createNoopSnapshot();
  }

  const snapshots = [
    ...takeCrossEntityBillingCacheSnapshots(queryClient),
    ...takeConvexQuerySnapshotsForFunctionNames(
      queryClient,
      VISIT_SNAPSHOT_QUERY_NAMES
    )
  ];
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

  const optimisticPlan = buildOptimisticTreatmentPlanListItem(
    body,
    optimisticTreatmentPlanId,
    optimisticInvoiceId,
    baseVisit,
    nowIso,
    optimisticVisit
  );
  syncTreatmentPlanListItemToCache(queryClient, optimisticPlan);
  upsertOptimisticInvoiceCachesForTreatmentPlan(queryClient, optimisticPlan);
  syncCrossEntityBillingFromVisits(
    queryClient,
    collectBillingSnapshotsForVisit(queryClient, {
      ...baseVisit,
      treatmentPlanId: optimisticTreatmentPlanId,
      invoiceId: optimisticInvoiceId
    })
  );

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
  const treatmentPlanListItem = toTreatmentPlanListItem(data);
  const cachedBaseVisit =
    getVisitFromCache(queryClient, snapshot.baseVisitId) ?? snapshot.baseVisit;

  replaceTreatmentPlanListItemInCache(
    queryClient,
    snapshot.optimisticTreatmentPlanId,
    treatmentPlanListItem
  );

  syncVisitResponseToCache(
    queryClient,
    applyCreatedTreatmentPlanVisitSummary(
      cachedBaseVisit,
      snapshot.baseVisitId,
      realTreatmentPlanId,
      data
    )
  );

  for (const visitSummary of data.visits) {
    const cachedVisit =
      getVisitFromCache(queryClient, visitSummary.id) ??
      (visitSummary.id === snapshot.baseVisitId
        ? snapshot.baseVisit
        : visitSummary.id === data.createdVisitId
          ? snapshot.optimisticVisit
          : null);

    if (!cachedVisit) {
      continue;
    }

    const nextVisit = applyCreatedTreatmentPlanVisitSummary(
      cachedVisit,
      visitSummary.id,
      realTreatmentPlanId,
      data
    );

    if (snapshot.optimisticVisitId && visitSummary.id === data.createdVisitId) {
      replaceOptimisticVisitInCache(
        queryClient,
        snapshot.optimisticVisitId,
        nextVisit
      );
      continue;
    }

    syncVisitResponseToCache(queryClient, nextVisit);
  }

  if (!snapshot.optimisticVisitId || !snapshot.optimisticVisit) {
    return;
  }

  const createdVisitId = data.createdVisitId;
  if (!createdVisitId) {
    removeVisitFromCache(queryClient, snapshot.optimisticVisitId);
  }

  upsertOptimisticInvoiceCachesForTreatmentPlan(
    queryClient,
    treatmentPlanListItem
  );
  syncCrossEntityBillingFromVisits(
    queryClient,
    data.visits.flatMap((visitSummary) => {
      const cachedVisit =
        getVisitFromCache(queryClient, visitSummary.id) ??
        (visitSummary.id === snapshot.baseVisitId
          ? snapshot.baseVisit
          : visitSummary.id === data.createdVisitId
            ? snapshot.optimisticVisit
            : null);

      return cachedVisit ? [cachedVisit] : [];
    })
  );
}

export function applyOptimisticTreatmentPlanDelete(
  queryClient: QueryClient,
  treatmentPlanId: string
): OptimisticTreatmentPlanDeleteSnapshot {
  const snapshots = [
    ...takeCrossEntityBillingCacheSnapshots(queryClient),
    ...takeConvexQuerySnapshotsForFunctionNames(
      queryClient,
      TREATMENT_PLAN_SNAPSHOT_QUERY_NAMES
    ),
    ...takeConvexQuerySnapshotsForFunctionNames(
      queryClient,
      VISIT_SNAPSHOT_QUERY_NAMES
    )
  ];
  const cachedPlan = getCachedTreatmentPlan(queryClient, treatmentPlanId);
  const invoiceId = cachedPlan?.invoice?.id ?? null;
  const visitIds = collectCachedVisitIdsForTreatmentPlan(
    queryClient,
    treatmentPlanId
  );

  removeTreatmentPlanFromCache(queryClient, treatmentPlanId);

  for (const visitId of visitIds) {
    removeVisitFromCache(queryClient, visitId);
    removeDashboardTodayVisitFromCache(queryClient, visitId);
  }

  if (invoiceId) {
    applyOptimisticInvoiceDelete(queryClient, invoiceId);
  }

  return {
    visitIds,
    rollback: () => restoreQueryCacheSnapshots(queryClient, snapshots)
  };
}

function buildTreatmentPlanListMeta(
  previous: TreatmentPlansListResponse['meta'],
  total: number,
  args: GetTreatmentPlansQueryParams
): TreatmentPlansListResponse['meta'] {
  const page = previous.page;
  const limit =
    args.page !== undefined || args.limit !== undefined
      ? previous.limit
      : Math.max(total, 1);
  const totalPages = Math.max(Math.ceil(total / limit), 1);

  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1
  };
}

function matchesTreatmentPlanListArgs(
  plan: TreatmentPlanListItem,
  args: GetTreatmentPlansQueryParams
): boolean {
  if (args.patientId && plan.patientId !== args.patientId) {
    return false;
  }

  return true;
}

function upsertTreatmentPlanInList(
  previous: TreatmentPlansListResponse | undefined,
  plan: TreatmentPlanListItem,
  args: GetTreatmentPlansQueryParams
): TreatmentPlansListResponse | undefined {
  if (!previous) {
    return previous;
  }

  if (!matchesTreatmentPlanListArgs(plan, args)) {
    return previous;
  }

  const existingIndex = previous.data.findIndex((item) => item.id === plan.id);
  const data =
    existingIndex === -1
      ? [plan, ...previous.data]
      : previous.data.map((item) => (item.id === plan.id ? plan : item));
  const total =
    existingIndex === -1 ? previous.meta.total + 1 : previous.meta.total;

  return {
    data,
    meta: buildTreatmentPlanListMeta(previous.meta, total, args)
  };
}

function replaceTreatmentPlanInList(
  previous: TreatmentPlansListResponse | undefined,
  optimisticTreatmentPlanId: string,
  plan: TreatmentPlanListItem,
  args: GetTreatmentPlansQueryParams
): TreatmentPlansListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const withoutOptimisticPlan = removeTreatmentPlanFromList(
    previous,
    optimisticTreatmentPlanId,
    args
  );

  return upsertTreatmentPlanInList(withoutOptimisticPlan, plan, args);
}

function removeTreatmentPlanFromList(
  previous: TreatmentPlansListResponse | undefined,
  treatmentPlanId: string,
  args: GetTreatmentPlansQueryParams
): TreatmentPlansListResponse | undefined {
  if (!previous || !previous.data.some((item) => item.id === treatmentPlanId)) {
    return previous;
  }

  const data = previous.data.filter((item) => item.id !== treatmentPlanId);
  const total = Math.max(0, previous.meta.total - 1);

  return {
    data,
    meta: buildTreatmentPlanListMeta(previous.meta, total, args)
  };
}

function getTreatmentPlanDetailQueryKey(treatmentPlanId: string) {
  return isLikelyConvexDocumentId(treatmentPlanId)
    ? treatmentPlanQueries.detail(treatmentPlanId).queryKey
    : null;
}

function setTreatmentPlanDetail(
  queryClient: QueryClient,
  plan: TreatmentPlanListItem
) {
  const detailQueryKey = getTreatmentPlanDetailQueryKey(plan.id);
  if (detailQueryKey) {
    queryClient.setQueryData(detailQueryKey, plan);
  }
}

export function syncTreatmentPlanToCache(
  queryClient: QueryClient,
  plan: TreatmentPlanListItem | UpdateTreatmentPlanResponse
): void {
  setTreatmentPlanDetail(queryClient, plan);
  updateMatchingConvexQueryData<TreatmentPlansListResponse>(
    queryClient,
    TREATMENT_PLAN_LIST_QUERY_NAME,
    (previous, args) =>
      args ? upsertTreatmentPlanInList(previous, plan, args) : previous
  );
}

function syncTreatmentPlanListItemToCache(
  queryClient: QueryClient,
  plan: TreatmentPlanListItem
): void {
  syncTreatmentPlanToCache(queryClient, plan);
}

export function applyOptimisticTreatmentPlanUpdate(
  queryClient: QueryClient,
  treatmentPlanId: string,
  body: UpdateTreatmentPlanRequest
): OptimisticTreatmentPlanUpdateSnapshot {
  const cachedPlan = getCachedTreatmentPlan(queryClient, treatmentPlanId);
  if (!cachedPlan) {
    return createNoopTreatmentPlanUpdateSnapshot();
  }

  const optimisticPlan = applyTreatmentPlanPatch(cachedPlan, body);
  const rollbacks: OptimisticCacheRollback[] = [];
  updateMatchingConvexQueryData<TreatmentPlansListResponse>(
    queryClient,
    TREATMENT_PLAN_LIST_QUERY_NAME,
    (previous, args) =>
      args
        ? upsertTreatmentPlanInList(previous, optimisticPlan, args)
        : previous,
    rollbacks
  );

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {});
}

export function replaceOptimisticTreatmentPlanUpdate(
  queryClient: QueryClient,
  snapshot: OptimisticTreatmentPlanUpdateSnapshot,
  plan: UpdateTreatmentPlanResponse
): void {
  snapshot.rollback();
  syncTreatmentPlanToCache(queryClient, plan);
}

function replaceTreatmentPlanListItemInCache(
  queryClient: QueryClient,
  optimisticTreatmentPlanId: string,
  plan: TreatmentPlanListItem
): void {
  setTreatmentPlanDetail(queryClient, plan);
  const optimisticDetailQueryKey = getTreatmentPlanDetailQueryKey(
    optimisticTreatmentPlanId
  );
  if (optimisticDetailQueryKey) {
    queryClient.removeQueries({
      queryKey: optimisticDetailQueryKey,
      exact: true
    });
  }
  updateMatchingConvexQueryData<TreatmentPlansListResponse>(
    queryClient,
    TREATMENT_PLAN_LIST_QUERY_NAME,
    (previous, args) =>
      args
        ? replaceTreatmentPlanInList(
            previous,
            optimisticTreatmentPlanId,
            plan,
            args
          )
        : previous
  );
}

function removeTreatmentPlanFromCache(
  queryClient: QueryClient,
  treatmentPlanId: string
): void {
  const detailQueryKey = getTreatmentPlanDetailQueryKey(treatmentPlanId);
  if (detailQueryKey) {
    queryClient.removeQueries({ queryKey: detailQueryKey, exact: true });
  }
  updateMatchingConvexQueryData<TreatmentPlansListResponse>(
    queryClient,
    TREATMENT_PLAN_LIST_QUERY_NAME,
    (previous, args) =>
      args
        ? removeTreatmentPlanFromList(previous, treatmentPlanId, args)
        : previous
  );
}
