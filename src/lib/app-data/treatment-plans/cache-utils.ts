import type { QueryClient } from '@/lib/react-query-compat';
import { syncInvoiceFromServer } from '../invoices/cache-utils';
import { visitsKeys } from '../visits/keys';
import type { VisitListResponse, VisitResponse } from '../visits/types';
import { keys } from './keys';
import type {
  CreateTreatmentPlanRequest,
  GetTreatmentPlansQueryParams,
  TreatmentPlanResponse,
  TreatmentPlansListResponse,
  UpdateTreatmentPlanRequest
} from './types';

export interface CreateTreatmentPlanMutationVariables extends CreateTreatmentPlanRequest {
  clientTempId?: string;
}

export interface TreatmentPlanOptimisticContext {
  previousDetail: TreatmentPlanResponse | undefined;
  previousLists: [readonly unknown[], TreatmentPlansListResponse | undefined][];
  previousVisitDetail?: VisitResponse;
  previousVisitLists?: [readonly unknown[], VisitListResponse | undefined][];
  tempId?: string;
  baseVisitId?: string;
}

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

function buildTreatmentPlanVisitSummary(visit: VisitResponse) {
  return {
    id: visit.id,
    dentistId: visit.dentistId,
    branchId: visit.branchId,
    title: visit.title ?? null,
    status: visit.status,
    scheduledAt: visit.scheduledAt ?? undefined,
    totalPrice: String(visit.totalPrice ?? 0),
    createdAt: visit.createdAt,
    updatedAt: visit.updatedAt
  };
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

function findVisitInCache(
  queryClient: QueryClient,
  visitId: string
): VisitResponse | undefined {
  const visitDetail = queryClient.getQueryData<VisitResponse>(
    visitsKeys.detail(visitId)
  );

  if (visitDetail) {
    return visitDetail;
  }

  const visitListQueries = getVisitListQueries(queryClient);

  for (const [, listData] of visitListQueries) {
    const visit = listData?.data.find((item) => item.id === visitId);
    if (visit) {
      return visit;
    }
  }

  return undefined;
}

function buildOptimisticTreatmentPlan(
  queryClient: QueryClient,
  variables: CreateTreatmentPlanMutationVariables,
  tempId: string
): TreatmentPlanResponse {
  const now = new Date().toISOString();
  const baseVisit = variables.baseVisitId
    ? findVisitInCache(queryClient, variables.baseVisitId)
    : undefined;

  return {
    id: tempId,
    patientId: variables.patientId,
    organizationId: baseVisit?.organizationId ?? '',
    title: variables.title,
    invoice: null,
    visits: baseVisit ? [buildTreatmentPlanVisitSummary(baseVisit)] : [],
    createdAt: now,
    updatedAt: now
  };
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

export async function onMutateCreateTreatmentPlan(
  queryClient: QueryClient,
  variables: CreateTreatmentPlanMutationVariables
): Promise<TreatmentPlanOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.lists(), exact: false });

  const previousLists = getTreatmentPlanListQueries(queryClient).map(
    ([queryKey, data]) =>
      [queryKey, data] as [
        readonly unknown[],
        TreatmentPlansListResponse | undefined
      ]
  );
  const tempId =
    variables.clientTempId ?? `temp-treatment-plan-${crypto.randomUUID()}`;
  const optimisticPlan = buildOptimisticTreatmentPlan(
    queryClient,
    variables,
    tempId
  );

  queryClient.setQueryData<TreatmentPlanResponse>(
    keys.detail(tempId),
    optimisticPlan
  );
  syncTreatmentPlanLists(queryClient, optimisticPlan);

  let previousVisitDetail: VisitResponse | undefined;
  let previousVisitLists:
    | [readonly unknown[], VisitListResponse | undefined][]
    | undefined;

  if (variables.baseVisitId) {
    await queryClient.cancelQueries({
      queryKey: visitsKeys.detail(variables.baseVisitId)
    });
    await queryClient.cancelQueries({
      queryKey: visitsKeys.lists(),
      exact: false
    });

    previousVisitDetail = queryClient.getQueryData<VisitResponse>(
      visitsKeys.detail(variables.baseVisitId)
    );
    previousVisitLists = getVisitListQueries(queryClient).map(
      ([queryKey, data]) =>
        [queryKey, data] as [readonly unknown[], VisitListResponse | undefined]
    );

    updateVisitTreatmentPlanReference(
      queryClient,
      variables.baseVisitId,
      tempId
    );
  }

  return {
    previousDetail: undefined,
    previousLists,
    previousVisitDetail,
    previousVisitLists,
    tempId,
    baseVisitId: variables.baseVisitId ?? undefined
  };
}

export async function onMutateUpdateTreatmentPlan(
  queryClient: QueryClient,
  treatmentPlanId: string,
  body: UpdateTreatmentPlanRequest
): Promise<TreatmentPlanOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: keys.detail(treatmentPlanId)
  });
  await queryClient.cancelQueries({ queryKey: keys.lists(), exact: false });

  const previousDetail = queryClient.getQueryData<TreatmentPlanResponse>(
    keys.detail(treatmentPlanId)
  );
  const previousLists = getTreatmentPlanListQueries(queryClient).map(
    ([queryKey, data]) =>
      [queryKey, data] as [
        readonly unknown[],
        TreatmentPlansListResponse | undefined
      ]
  );
  const fallbackPlan =
    previousDetail ??
    previousLists
      .flatMap(([, data]) => data?.data ?? [])
      .find((item) => item.id === treatmentPlanId);

  if (previousDetail) {
    const nextTitle =
      body.title === undefined
        ? previousDetail.title
        : (body.title ?? previousDetail.title);
    queryClient.setQueryData<TreatmentPlanResponse>(
      keys.detail(treatmentPlanId),
      {
        ...previousDetail,
        ...body,
        title: nextTitle,
        updatedAt: new Date().toISOString()
      }
    );
  }

  if (fallbackPlan) {
    const nextTitle =
      body.title === undefined
        ? fallbackPlan.title
        : (body.title ?? fallbackPlan.title);
    syncTreatmentPlanLists(
      queryClient,
      {
        ...fallbackPlan,
        ...body,
        title: nextTitle,
        updatedAt: new Date().toISOString()
      },
      { replaceId: treatmentPlanId }
    );
  }

  return {
    previousDetail,
    previousLists
  };
}

export function onErrorTreatmentPlan(
  queryClient: QueryClient,
  treatmentPlanId: string | undefined,
  context: TreatmentPlanOptimisticContext | undefined
): void {
  if (!context) {
    if (treatmentPlanId) {
      queryClient.invalidateQueries({ queryKey: keys.detail(treatmentPlanId) });
    }
    queryClient.invalidateQueries({ queryKey: keys.lists() });

    return;
  }

  for (const [queryKey, data] of context.previousLists) {
    queryClient.setQueryData(queryKey, data);
  }

  if (treatmentPlanId && context.previousDetail) {
    queryClient.setQueryData(
      keys.detail(treatmentPlanId),
      context.previousDetail
    );
  } else if (context.tempId) {
    queryClient.removeQueries({ queryKey: keys.detail(context.tempId) });
  }

  if (context.baseVisitId) {
    if (context.previousVisitDetail) {
      queryClient.setQueryData(
        visitsKeys.detail(context.baseVisitId),
        context.previousVisitDetail
      );
    }

    for (const [queryKey, data] of context.previousVisitLists ?? []) {
      queryClient.setQueryData(queryKey, data);
    }
  }
}

export function setCreatedTreatmentPlanFromResponse(
  queryClient: QueryClient,
  plan: TreatmentPlanResponse,
  context: TreatmentPlanOptimisticContext | undefined
): void {
  queryClient.setQueryData<TreatmentPlanResponse>(keys.detail(plan.id), plan);

  if (context?.tempId) {
    queryClient.removeQueries({ queryKey: keys.detail(context.tempId) });
  }

  syncTreatmentPlanLists(queryClient, plan, {
    replaceId: context?.tempId
  });

  if (context?.baseVisitId) {
    updateVisitTreatmentPlanReference(
      queryClient,
      context.baseVisitId,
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
