import { api as convexApi } from '@/lib/convex/api';
import { queries as treatmentPlanQueries } from '@/lib/convex/data/treatment-plans/queries';
import type {
  GetTreatmentPlansQueryParams,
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
