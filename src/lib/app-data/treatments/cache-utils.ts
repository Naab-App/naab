import type { QueryClient } from '@/lib/react-query-compat';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import { dashboardKeys } from '../dashboard/keys';
import type {
  DashboardInitResponse,
  PopularTreatmentsResponse
} from '../dashboard/types';
import { treatmentsKeys } from './keys';
import type {
  CreateTreatmentRequest,
  TreatmentListResponse,
  TreatmentResponse,
  TreatmentSummaryListResponse,
  UpdateTreatmentRequest
} from './types';

type TreatmentListItem = TreatmentListResponse['data'][number];
type TreatmentSummaryItem = TreatmentSummaryListResponse['data'][number];

type QuerySnapshot<TData> = [readonly unknown[], TData | undefined];

export type TreatmentOptimisticContext = OptimisticContext<
  TreatmentResponse,
  TreatmentListResponse,
  TreatmentSummaryListResponse
> & {
  previousPopularTreatments?: QuerySnapshot<PopularTreatmentsResponse>[];
  previousDashboardInit?: QuerySnapshot<DashboardInitResponse>[];
};

const cacheUtils = createCacheUtils<
  TreatmentResponse,
  TreatmentListResponse,
  CreateTreatmentRequest,
  UpdateTreatmentRequest,
  TreatmentListItem,
  TreatmentSummaryItem,
  TreatmentSummaryListResponse
>({
  keys: {
    all: treatmentsKeys.all,
    lists: treatmentsKeys.lists,
    detail: treatmentsKeys.detail
  },
  createOptimisticItem: (newTreatment) => {
    const color = newTreatment.color ?? '#888888';
    return {
      id: `optimistic-treatment-${crypto.randomUUID()}`,
      organizationId: '',
      name: newTreatment.name,
      code: newTreatment.code ?? null,
      description: newTreatment.description ?? null,
      color,
      price: String(newTreatment.price),
      sortOrder: newTreatment.sortOrder ?? 0,
      isActive: newTreatment.isActive ?? true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  },
  summary: {
    keys: { summaries: treatmentsKeys.summaries },
    createOptimisticSummary: (newTreatment) => {
      const color = newTreatment.color ?? '#888888';
      return {
        id: `optimistic-treatment-${crypto.randomUUID()}`,
        name: newTreatment.name,
        code: newTreatment.code ?? null,
        color,
        price: String(newTreatment.price),
        isActive: newTreatment.isActive ?? true,
        sortOrder: newTreatment.sortOrder ?? 0
      };
    },
    shouldUpdateSummary: (updates) =>
      updates.name !== undefined ||
      updates.code !== undefined ||
      updates.color !== undefined ||
      updates.price !== undefined ||
      updates.isActive !== undefined ||
      updates.sortOrder !== undefined,
    updateSummaryItem: (item, updates) => ({
      ...item,
      ...(updates.name !== undefined ? { name: updates.name } : {}),
      ...(updates.code !== undefined ? { code: updates.code } : {}),
      ...(updates.color !== undefined
        ? { color: updates.color ?? item.color }
        : {}),
      ...(updates.price !== undefined ? { price: String(updates.price) } : {}),
      ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
      ...(updates.sortOrder !== undefined ? { sortOrder: updates.sortOrder } : {})
    })
  }
});

function toSummaryItem(
  treatment: TreatmentResponse
): TreatmentSummaryListResponse['data'][number] {
  return {
    id: treatment.id,
    name: treatment.name,
    code: treatment.code ?? null,
    color: treatment.color,
    price: treatment.price,
    isActive: treatment.isActive,
    sortOrder: treatment.sortOrder
  };
}

function isMatchingOptimisticListItem(
  item: TreatmentListItem,
  treatment: TreatmentResponse
): boolean {
  return (
    item.id !== treatment.id &&
    item.organizationId === '' &&
    item.name === treatment.name &&
    item.code === (treatment.code ?? null) &&
    item.description === (treatment.description ?? null) &&
    item.color === treatment.color &&
    String(item.price) === String(treatment.price) &&
    item.sortOrder === treatment.sortOrder &&
    item.isActive === treatment.isActive
  );
}

function isMatchingOptimisticSummaryItem(
  item: TreatmentSummaryItem,
  treatment: TreatmentResponse
): boolean {
  return (
    item.id !== treatment.id &&
    item.name === treatment.name &&
    item.code === (treatment.code ?? null) &&
    item.color === treatment.color &&
    String(item.price) === String(treatment.price) &&
    item.sortOrder === treatment.sortOrder &&
    item.isActive === treatment.isActive
  );
}

export const onMutateCreateTreatment = cacheUtils.onMutateCreate;

function getPreviousTreatmentName(
  treatmentId: string,
  context: OptimisticContext<
    TreatmentResponse,
    TreatmentListResponse,
    TreatmentSummaryListResponse
  >
): string | undefined {
  if (context.previousDetail?.name) {
    return context.previousDetail.name;
  }

  for (const list of context.previousLists.values()) {
    const matchingItem = list.data.find((item) => item.id === treatmentId);
    if (matchingItem?.name) {
      return matchingItem.name;
    }
  }

  if (context.previousSummaries) {
    for (const summary of context.previousSummaries.values()) {
      const matchingItem = summary.data.find((item) => item.id === treatmentId);
      if (matchingItem?.name) {
        return matchingItem.name;
      }
    }
  }

  return undefined;
}

function renamePopularTreatments(
  data: PopularTreatmentsResponse | undefined,
  previousName: string,
  nextName: string
): PopularTreatmentsResponse | undefined {
  if (!data?.data?.length) return data;

  let didUpdate = false;
  const nextData = data.data.map((item) => {
    if (item.title !== previousName) {
      return item;
    }

    didUpdate = true;

    return {
      ...item,
      title: nextName
    };
  });

  if (!didUpdate) {
    return data;
  }

  return {
    ...data,
    data: nextData
  };
}

export async function onMutateUpdateTreatment(
  queryClient: QueryClient,
  treatmentId: string,
  updates: Partial<UpdateTreatmentRequest>
): Promise<TreatmentOptimisticContext> {
  const context = await cacheUtils.onMutateUpdate(
    queryClient,
    treatmentId,
    updates
  );

  if (typeof updates.name !== 'string') {
    return context;
  }

  const previousName = getPreviousTreatmentName(treatmentId, context);
  const nextName = updates.name.trim();
  if (!previousName || !nextName || previousName === nextName) {
    return context;
  }

  await queryClient.cancelQueries({
    queryKey: dashboardKeys.popularTreatments(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: dashboardKeys.init(),
    exact: false
  });

  const previousPopularTreatments =
    queryClient.getQueriesData<PopularTreatmentsResponse>({
      queryKey: dashboardKeys.popularTreatments()
    }) as QuerySnapshot<PopularTreatmentsResponse>[];
  const previousDashboardInit =
    queryClient.getQueriesData<DashboardInitResponse>({
      queryKey: dashboardKeys.init()
    }) as QuerySnapshot<DashboardInitResponse>[];

  queryClient.setQueriesData<PopularTreatmentsResponse>(
    { queryKey: dashboardKeys.popularTreatments() },
    (old) => renamePopularTreatments(old, previousName, nextName)
  );

  queryClient.setQueriesData<DashboardInitResponse>(
    { queryKey: dashboardKeys.init() },
    (old) => {
      if (!old) return old;

      const nextPopularTreatments =
        renamePopularTreatments(
          old.popularTreatments,
          previousName,
          nextName
        ) ?? old.popularTreatments;
      if (nextPopularTreatments === old.popularTreatments) {
        return old;
      }

      return {
        ...old,
        popularTreatments: nextPopularTreatments
      };
    }
  );

  return {
    ...context,
    previousPopularTreatments,
    previousDashboardInit
  };
}

export function onErrorTreatment(
  queryClient: QueryClient,
  treatmentId: string | undefined,
  context: TreatmentOptimisticContext | undefined
): void {
  cacheUtils.onError(queryClient, treatmentId, context);
  if (!context) {
    return;
  }

  if (context.previousPopularTreatments) {
    for (const [queryKey, data] of context.previousPopularTreatments) {
      queryClient.setQueryData(queryKey, data);
    }
  }

  if (context.previousDashboardInit) {
    for (const [queryKey, data] of context.previousDashboardInit) {
      queryClient.setQueryData(queryKey, data);
    }
  }
}

export function onSettledTreatment(
  _queryClient: QueryClient,
  _treatmentId?: string
): void {
  // No invalidation: optimistic updates and success reconciliation keep cache in sync.
}

export function onSuccessCreateTreatment(
  queryClient: QueryClient,
  treatment: TreatmentResponse
): void {
  queryClient.setQueriesData<TreatmentListResponse>(
    { queryKey: treatmentsKeys.lists() },
    (old) => {
      if (!old) return old;

      let removedOptimistic = false;
      const withoutOptimistic = old.data.filter((item) => {
        if (
          !removedOptimistic &&
          isMatchingOptimisticListItem(item, treatment)
        ) {
          removedOptimistic = true;

          return false;
        }

        return true;
      });
      const existingIndex = withoutOptimistic.findIndex(
        (item) => item.id === treatment.id
      );

      const data =
        existingIndex >= 0
          ? withoutOptimistic.map((item, index) =>
              index === existingIndex ? treatment : item
            )
          : [treatment, ...withoutOptimistic];

      const nextTotal =
        removedOptimistic || existingIndex >= 0
          ? old.meta.total
          : old.meta.total + 1;

      return {
        ...old,
        data,
        meta: {
          ...old.meta,
          total: nextTotal
        }
      };
    }
  );

  const summaryItem = toSummaryItem(treatment);
  queryClient.setQueriesData<TreatmentSummaryListResponse>(
    { queryKey: treatmentsKeys.summaries() },
    (old) => {
      if (!old) return old;

      let removedOptimistic = false;
      const withoutOptimistic = old.data.filter((item) => {
        if (
          !removedOptimistic &&
          isMatchingOptimisticSummaryItem(item, treatment)
        ) {
          removedOptimistic = true;

          return false;
        }

        return true;
      });
      const existingIndex = withoutOptimistic.findIndex(
        (item) => item.id === treatment.id
      );

      const data =
        existingIndex >= 0
          ? withoutOptimistic.map((item, index) =>
              index === existingIndex ? summaryItem : item
            )
          : [summaryItem, ...withoutOptimistic];

      return {
        ...old,
        data
      };
    }
  );

  queryClient.setQueryData<TreatmentResponse>(
    treatmentsKeys.detail(treatment.id),
    treatment
  );
}

export function onSuccessUpdateTreatment(
  queryClient: QueryClient,
  treatmentId: string,
  treatment: TreatmentResponse
): void {
  const summaryItem = toSummaryItem(treatment);

  queryClient.setQueryData<TreatmentResponse>(
    treatmentsKeys.detail(treatmentId),
    treatment
  );
  queryClient.setQueriesData<TreatmentListResponse>(
    { queryKey: treatmentsKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((item) =>
          item.id === treatmentId ? treatment : item
        )
      };
    }
  );
  queryClient.setQueriesData<TreatmentSummaryListResponse>(
    { queryKey: treatmentsKeys.summaries() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((item) =>
          item.id === treatmentId ? summaryItem : item
        )
      };
    }
  );
}

export function onSettledCreateTreatment(
  _queryClient: QueryClient,
  _treatmentId?: string
): void {
  // No invalidation: optimistic updates and success reconciliation keep cache in sync.
}
