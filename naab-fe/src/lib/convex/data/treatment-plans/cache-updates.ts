import { api as convexApi } from '@/lib/convex/api';
import { updateMatchingConvexQueryData } from '@/lib/convex/cache-updates';
import { queries as treatmentPlanQueries } from '@/lib/convex/data/treatment-plans/queries';
import type {
  GetTreatmentPlansQueryParams,
  TreatmentPlanListItem,
  TreatmentPlansListResponse
} from '@/lib/convex/data/treatment-plans/types';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const CONVEX_QUERY = 'convexQuery';
const TREATMENT_PLAN_LIST_QUERY_NAME = getFunctionName(
  convexApi.treatmentPlans.listDetailed
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

type TreatmentPlanListQueryKey = readonly [
  typeof CONVEX_QUERY,
  string,
  GetTreatmentPlansQueryParams
];

function isTreatmentPlanListQueryKey(
  queryKey: readonly unknown[]
): queryKey is TreatmentPlanListQueryKey {
  return (
    queryKey[0] === CONVEX_QUERY &&
    queryKey[1] === TREATMENT_PLAN_LIST_QUERY_NAME &&
    isRecord(queryKey[2])
  );
}

function buildListMeta(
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
    existingIndex === -1
      ? previous.meta.total + 1
      : previous.meta.total;

  return {
    data,
    meta: buildListMeta(previous.meta, total, args)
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
    meta: buildListMeta(previous.meta, total, args)
  };
}

function getTreatmentPlanDetailQueryKey(treatmentPlanId: string) {
  return isLikelyConvexDocumentId(treatmentPlanId)
    ? treatmentPlanQueries.detail(treatmentPlanId).queryKey
    : null;
}

export function syncTreatmentPlanListItemToCache(
  queryClient: QueryClient,
  plan: TreatmentPlanListItem
): void {
  const detailQueryKey = getTreatmentPlanDetailQueryKey(plan.id);
  if (detailQueryKey) {
    queryClient.setQueryData(detailQueryKey, plan);
  }

  updateMatchingConvexQueryData<TreatmentPlansListResponse>(
    queryClient,
    TREATMENT_PLAN_LIST_QUERY_NAME,
    (previous, args) =>
      args ? upsertTreatmentPlanInList(previous, plan, args) : previous
  );
}

export function replaceTreatmentPlanListItemInCache(
  queryClient: QueryClient,
  optimisticTreatmentPlanId: string,
  plan: TreatmentPlanListItem
): void {
  const detailQueryKey = getTreatmentPlanDetailQueryKey(plan.id);
  if (detailQueryKey) {
    queryClient.setQueryData(detailQueryKey, plan);
  }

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

export function removeTreatmentPlanFromCache(
  queryClient: QueryClient,
  treatmentPlanId: string
): void {
  const detailQueryKey = getTreatmentPlanDetailQueryKey(treatmentPlanId);
  if (detailQueryKey) {
    queryClient.removeQueries({
      queryKey: detailQueryKey,
      exact: true
    });
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isTreatmentPlanListQueryKey(query.queryKey)
  });

  for (const query of queries) {
    const queryKey = query.queryKey;

    if (!isTreatmentPlanListQueryKey(queryKey)) {
      continue;
    }

    const args = queryKey[2];

    queryClient.setQueryData<TreatmentPlansListResponse>(queryKey, (previous) =>
      removeTreatmentPlanFromList(previous, treatmentPlanId, args)
    );
  }
}
