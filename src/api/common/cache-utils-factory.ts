import type { QueryClient } from '@tanstack/react-query';

export interface OptimisticContext<
  TDetail,
  TList,
  TSummaryList = SummaryListResponse<unknown>
> {
  previousDetail: TDetail | undefined;
  previousLists: Map<string, TList>;
  previousSummaries?: Map<string, TSummaryList>;
}

export interface PaginatedListResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface SummaryListResponse<T> {
  data: T[];
}

export interface SummaryConfig<TSummaryItem, TCreate, TUpdate> {
  keys: {
    summaries: () => readonly unknown[];
  };
  createOptimisticSummary?: (newItem: TCreate) => TSummaryItem;
  getSummaryId?: (item: TSummaryItem) => string;
  shouldUpdateSummary?: (updates: Partial<TUpdate>) => boolean;
  updateSummaryItem?: (
    item: TSummaryItem,
    updates: Partial<TUpdate>
  ) => TSummaryItem;
}

export interface CacheUtilsConfig<
  TListItem,
  TCreate,
  TUpdate,
  TSummaryItem = unknown
> {
  keys: {
    all: readonly unknown[];
    lists: () => readonly unknown[];
    detail: (id: string) => readonly unknown[];
  };
  createOptimisticItem?: (newItem: TCreate) => TListItem;
  getItemId?: (item: TListItem) => string;
  summary?: SummaryConfig<TSummaryItem, TCreate, TUpdate>;
  additionalInvalidations?: (queryClient: QueryClient) => void;
}

function saveAllQueries<T>(
  queryClient: QueryClient,
  queryKey: readonly unknown[]
): Map<string, T> {
  const allQueries = queryClient.getQueriesData<T>({ queryKey });
  return new Map(
    allQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data as T])
  );
}

function restoreAllQueries<T>(
  queryClient: QueryClient,
  previousQueries: Map<string, T>
): void {
  for (const [keyStr, data] of previousQueries) {
    const key = JSON.parse(keyStr) as readonly unknown[];
    queryClient.setQueryData(key, data);
  }
}

export function createCacheUtils<
  TDetail,
  TList extends PaginatedListResponse<TListItem>,
  TCreate,
  TUpdate,
  TListItem,
  TSummaryItem = unknown,
  TSummaryList extends
    SummaryListResponse<TSummaryItem> = SummaryListResponse<TSummaryItem>
>(config: CacheUtilsConfig<TListItem, TCreate, TUpdate, TSummaryItem>) {
  const {
    keys,
    createOptimisticItem,
    getItemId = (item: TListItem) => (item as { id: string }).id,
    summary,
    additionalInvalidations
  } = config;
  const getSummaryId =
    summary?.getSummaryId ??
    ((item: TSummaryItem) => (item as { id: string }).id);

  async function onMutateCreate(
    queryClient: QueryClient,
    newItem: TCreate
  ): Promise<OptimisticContext<TDetail, TList, TSummaryList>> {
    await queryClient.cancelQueries({ queryKey: keys.lists(), exact: false });
    if (summary) {
      await queryClient.cancelQueries({
        queryKey: summary.keys.summaries(),
        exact: false
      });
    }
    const previousLists = saveAllQueries<TList>(queryClient, keys.lists());
    const previousSummaries = summary
      ? saveAllQueries<TSummaryList>(queryClient, summary.keys.summaries())
      : undefined;
    if (createOptimisticItem) {
      const optimisticItem = createOptimisticItem(newItem);
      queryClient.setQueriesData<TList>({ queryKey: keys.lists() }, (old) => {
        if (!old) return old;
        return {
          ...old,
          data: [optimisticItem, ...old.data],
          meta: { ...old.meta, total: old.meta.total + 1 }
        } as TList;
      });
    }
    if (summary?.createOptimisticSummary) {
      const optimisticSummary = summary.createOptimisticSummary(newItem);
      queryClient.setQueriesData<TSummaryList>(
        { queryKey: summary.keys.summaries() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: [optimisticSummary, ...old.data]
          } as TSummaryList;
        }
      );
    }
    return { previousDetail: undefined, previousLists, previousSummaries };
  }

  async function onMutateUpdate(
    queryClient: QueryClient,
    id: string,
    updates: Partial<TUpdate>
  ): Promise<OptimisticContext<TDetail, TList, TSummaryList>> {
    await queryClient.cancelQueries({ queryKey: keys.detail(id) });
    await queryClient.cancelQueries({ queryKey: keys.lists(), exact: false });
    if (summary) {
      await queryClient.cancelQueries({
        queryKey: summary.keys.summaries(),
        exact: false
      });
    }
    const previousDetail = queryClient.getQueryData<TDetail>(keys.detail(id));
    const previousLists = saveAllQueries<TList>(queryClient, keys.lists());
    const previousSummaries = summary
      ? saveAllQueries<TSummaryList>(queryClient, summary.keys.summaries())
      : undefined;
    if (previousDetail) {
      queryClient.setQueryData<TDetail>(keys.detail(id), {
        ...previousDetail,
        ...updates,
        updatedAt: new Date().toISOString()
      } as TDetail);
    }
    queryClient.setQueriesData<TList>({ queryKey: keys.lists() }, (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.map((item) =>
          getItemId(item) === id
            ? { ...item, ...updates, updatedAt: new Date().toISOString() }
            : item
        )
      } as TList;
    });
    if (
      summary &&
      (!summary.shouldUpdateSummary || summary.shouldUpdateSummary(updates))
    ) {
      queryClient.setQueriesData<TSummaryList>(
        { queryKey: summary.keys.summaries() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((item) =>
              getSummaryId(item) === id
                ? summary.updateSummaryItem
                  ? summary.updateSummaryItem(item, updates)
                  : { ...item, ...updates }
                : item
            )
          } as TSummaryList;
        }
      );
    }
    return { previousDetail, previousLists, previousSummaries };
  }

  async function onMutateDelete(
    queryClient: QueryClient,
    id: string
  ): Promise<OptimisticContext<TDetail, TList, TSummaryList>> {
    await queryClient.cancelQueries({ queryKey: keys.detail(id) });
    await queryClient.cancelQueries({ queryKey: keys.lists(), exact: false });
    if (summary) {
      await queryClient.cancelQueries({
        queryKey: summary.keys.summaries(),
        exact: false
      });
    }
    const previousDetail = queryClient.getQueryData<TDetail>(keys.detail(id));
    const previousLists = saveAllQueries<TList>(queryClient, keys.lists());
    const previousSummaries = summary
      ? saveAllQueries<TSummaryList>(queryClient, summary.keys.summaries())
      : undefined;
    queryClient.setQueriesData<TList>({ queryKey: keys.lists() }, (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.filter((item) => getItemId(item) !== id),
        meta: { ...old.meta, total: Math.max(0, old.meta.total - 1) }
      } as TList;
    });
    if (summary) {
      queryClient.setQueriesData<TSummaryList>(
        { queryKey: summary.keys.summaries() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.filter((item) => getSummaryId(item) !== id)
          } as TSummaryList;
        }
      );
    }
    queryClient.removeQueries({ queryKey: keys.detail(id) });
    return { previousDetail, previousLists, previousSummaries };
  }

  function onError(
    queryClient: QueryClient,
    id: string | undefined,
    context: OptimisticContext<TDetail, TList, TSummaryList> | undefined
  ): void {
    if (context?.previousDetail && id) {
      queryClient.setQueryData(keys.detail(id), context.previousDetail);
    }
    if (context?.previousLists) {
      restoreAllQueries(queryClient, context.previousLists);
    }
    if (context?.previousSummaries) {
      restoreAllQueries(queryClient, context.previousSummaries);
    }
  }

  function onSettled(queryClient: QueryClient, id?: string): void {
    queryClient.invalidateQueries({ queryKey: keys.all });
    if (id) {
      queryClient.invalidateQueries({ queryKey: keys.detail(id) });
    }
    additionalInvalidations?.(queryClient);
  }

  return {
    onMutateCreate,
    onMutateUpdate,
    onMutateDelete,
    onError,
    onSettled
  };
}
