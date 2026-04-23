import type { QueryClient } from '@/lib/react-query-compat';
import { syncInvoiceFromServer } from '../invoices/cache-utils';
import { visitsKeys } from '../visits/keys';
import type { VisitListResponse, VisitResponse } from '../visits/types';
import { keys } from './keys';
import type {
  GetTreatmentPlansQueryParams,
  TreatmentPlanResponse,
  TreatmentPlansListResponse
} from './types';
import type { CreateTreatmentPlanMutationVariables } from './cache-types';

export type { CreateTreatmentPlanMutationVariables } from './cache-types';

function matchesTreatmentPlanFilters(
  plan: TreatmentPlanResponse,
  filters?: GetTreatmentPlansQueryParams
): boolean {
  if (!filters) {
    return true;
  }

  if (filters.patientId && filters.patientId !== plan.patientId) {
    return false;
  }

  if (filters.search) {
    const searchTerm = filters.search.trim().toLowerCase();
    if (
      searchTerm.length > 0 &&
      !plan.title.toLowerCase().includes(searchTerm)
    ) {
      return false;
    }
  }

  return true;
}

function sortTreatmentPlans(
  items: TreatmentPlanResponse[],
  filters?: GetTreatmentPlansQueryParams
): TreatmentPlanResponse[] {
  const sortBy = filters?.sortBy ?? 'createdAt';
  const sortOrder = filters?.sortOrder ?? 'desc';
  const sorted = [...items].sort((a, b) => {
    if (sortBy === 'title') {
      return a.title.localeCompare(b.title);
    }

    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  return sortOrder === 'asc' ? sorted : sorted.reverse();
}

function getListFilters(
  queryKey: readonly unknown[]
): GetTreatmentPlansQueryParams | undefined {
  return queryKey[2] as GetTreatmentPlansQueryParams | undefined;
}

function getTreatmentPlanListQueries(queryClient: QueryClient) {
  return queryClient.getQueriesData<TreatmentPlansListResponse>({
    queryKey: keys.lists()
  });
}

function getVisitListQueries(queryClient: QueryClient) {
  return queryClient.getQueriesData<VisitListResponse>({
    queryKey: visitsKeys.lists()
  });
}

function updateVisitTreatmentPlanReference(
  queryClient: QueryClient,
  visitId: string,
  treatmentPlanId: string
): void {
  queryClient.setQueryData<VisitResponse>(visitsKeys.detail(visitId), (old) => {
    if (!old) {
      return old;
    }

    return {
      ...old,
      treatmentPlanId
    };
  });

  const visitListQueries = getVisitListQueries(queryClient);

  for (const [queryKey, existingData] of visitListQueries) {
    if (
      !existingData ||
      !existingData.data.some((visit) => visit.id === visitId)
    ) {
      continue;
    }

    queryClient.setQueryData<VisitListResponse>(queryKey, {
      ...existingData,
      data: existingData.data.map((visit) =>
        visit.id === visitId
          ? {
              ...visit,
              treatmentPlanId
            }
          : visit
      )
    });
  }
}

export function syncTreatmentPlanLists(
  queryClient: QueryClient,
  plan: TreatmentPlanResponse,
  options?: {
    replaceId?: string;
  }
): void {
  const listQueries = getTreatmentPlanListQueries(queryClient);

  for (const [queryKey, existingData] of listQueries) {
    if (!existingData) {
      continue;
    }

    const filters = getListFilters(queryKey);
    const shouldInclude = matchesTreatmentPlanFilters(plan, filters);
    const replaceIds = new Set(
      [plan.id, options?.replaceId].filter(
        (value): value is string =>
          typeof value === 'string' && value.length > 0
      )
    );
    const removedCount = existingData.data.filter((item) =>
      replaceIds.has(item.id)
    ).length;
    const nextBaseData = existingData.data.filter(
      (item) => !replaceIds.has(item.id)
    );
    const nextData = shouldInclude
      ? sortTreatmentPlans([...nextBaseData, plan], filters)
      : nextBaseData;
    const addedCount = shouldInclude ? 1 : 0;
    const totalDelta = addedCount - removedCount;

    queryClient.setQueryData<TreatmentPlansListResponse>(queryKey, {
      ...existingData,
      data: nextData,
      meta: {
        ...existingData.meta,
        total: Math.max(0, existingData.meta.total + totalDelta)
      }
    });
  }
}

export function setCreatedTreatmentPlanFromResponse(
  queryClient: QueryClient,
  plan: TreatmentPlanResponse,
  variables: CreateTreatmentPlanMutationVariables
): void {
  queryClient.setQueryData<TreatmentPlanResponse>(keys.detail(plan.id), plan);

  syncTreatmentPlanLists(queryClient, plan, {});

  if (variables.baseVisitId) {
    updateVisitTreatmentPlanReference(
      queryClient,
      variables.baseVisitId,
      plan.id
    );
  }

  if (plan.invoice?.id) {
    void syncInvoiceFromServer(queryClient, plan.invoice.id);
  }
}

export function setUpdatedTreatmentPlanFromResponse(
  queryClient: QueryClient,
  plan: TreatmentPlanResponse
): void {
  queryClient.setQueryData<TreatmentPlanResponse>(keys.detail(plan.id), plan);
  syncTreatmentPlanLists(queryClient, plan, {
    replaceId: plan.id
  });
}
