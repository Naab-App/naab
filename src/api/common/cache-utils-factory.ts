import type { QueryClient } from '@tanstack/react-query';

export interface OptimisticContext<
  TDetail,
  TList,
  TSummaryList = SummaryListResponse<unknown>
> {
  previousDetail: TDetail | undefined;
  previousLists: Map<string, TList>;
  previousSummaries?: Map<string, TSummaryList>;
  tempId?: string;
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

export interface SummaryConfig<
  TSummaryItem,
  TCreate,
  TUpdate,
  TDetail = unknown
> {
  keys: {
    summaries: () => readonly unknown[];
  };
  createOptimisticSummary?: (newItem: TCreate, tempId?: string) => TSummaryItem;
  createSummaryFromResponse?: (data: TDetail) => TSummaryItem;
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
  TSummaryItem = unknown,
  TDetail = TListItem
> {
  keys: {
    all: readonly unknown[];
    lists: () => readonly unknown[];
    detail: (id: string) => readonly unknown[];
  };
  createOptimisticItem?: (newItem: TCreate) => TListItem;
  getItemId?: (item: TListItem) => string;
  summary?: SummaryConfig<TSummaryItem, TCreate, TUpdate, TDetail>;
  additionalInvalidations?: (queryClient: QueryClient) => void;
}

export function createCacheUtils<
  TDetail,
  TList extends PaginatedListResponse<TListItem>,
  TCreate,
  TUpdate,
  TListItem,
  TSummaryItem = unknown,
  TSummaryList extends SummaryListResponse<TSummaryItem> =
    SummaryListResponse<TSummaryItem>
>(
  config: CacheUtilsConfig<TListItem, TCreate, TUpdate, TSummaryItem, TDetail>
) {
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

  function saveListQueries(queryClient: QueryClient): Map<string, TList> {
    const listQueries = queryClient.getQueriesData<TList>({
      queryKey: keys.lists()
    });

    return new Map(
      listQueries
        .filter(([, data]) => data !== undefined)
        .map(([queryKey, data]) => [JSON.stringify(queryKey), data as TList])
    );
  }

  function saveSummaryQueries(
    queryClient: QueryClient
  ): Map<string, TSummaryList> | undefined {
    if (!summary) return undefined;

    const summaryQueries = queryClient.getQueriesData<TSummaryList>({
      queryKey: summary.keys.summaries()
    });

    return new Map(
      summaryQueries
        .filter(([, data]) => data !== undefined)
        .map(([queryKey, data]) => [
          JSON.stringify(queryKey),
          data as TSummaryList
        ])
    );
  }

  function restoreQueriesFromMap<TData>(
    queryClient: QueryClient,
    previousQueries: Map<string, TData> | undefined
  ): void {
    if (!previousQueries) return;

    for (const [serializedKey, data] of previousQueries) {
      const queryKey = JSON.parse(serializedKey) as readonly unknown[];
      queryClient.setQueryData(queryKey, data);
    }
  }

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
    const previousLists = saveListQueries(queryClient);
    const previousSummaries = saveSummaryQueries(queryClient);
    let tempId: string | undefined;
    if (createOptimisticItem) {
      const optimisticItem = createOptimisticItem(newItem);
      tempId = getItemId(optimisticItem);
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
      const optimisticSummary = summary.createOptimisticSummary(
        newItem,
        tempId
      );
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

    return {
      previousDetail: undefined,
      previousLists,
      previousSummaries,
      tempId
    };
  }

  function setCreatedFromResponse(
    queryClient: QueryClient,
    tempId: string,
    data: TDetail
  ): void {
    queryClient.setQueryData<TDetail>(
      keys.detail((data as { id: string }).id),
      data
    );
    queryClient.setQueriesData<TList>({ queryKey: keys.lists() }, (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((item) =>
          getItemId(item) === tempId ? (data as unknown as TListItem) : item
        )
      } as TList;
    });
    if (summary?.createSummaryFromResponse) {
      const summaryItem = summary.createSummaryFromResponse(data);
      queryClient.setQueriesData<TSummaryList>(
        { queryKey: summary.keys.summaries() },
        (old) => {
          if (!old) return old;

          return {
            ...old,
            data: old.data.map((item) =>
              getSummaryId(item) === tempId ? summaryItem : item
            )
          } as TSummaryList;
        }
      );
    }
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
    const previousLists = saveListQueries(queryClient);
    const previousSummaries = saveSummaryQueries(queryClient);
    const previousDetail = queryClient.getQueryData<TDetail>(keys.detail(id));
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

    return {
      previousDetail,
      previousLists,
      previousSummaries
    };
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
    const previousLists = saveListQueries(queryClient);
    const previousSummaries = saveSummaryQueries(queryClient);
    const previousDetail = queryClient.getQueryData<TDetail>(keys.detail(id));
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

    return {
      previousDetail,
      previousLists,
      previousSummaries
    };
  }

  function onError(
    queryClient: QueryClient,
    id: string | undefined,
    context: OptimisticContext<TDetail, TList, TSummaryList> | undefined
  ): void {
    if (context) {
      restoreQueriesFromMap(queryClient, context.previousLists);
      restoreQueriesFromMap(queryClient, context.previousSummaries);

      if (id && context.previousDetail) {
        queryClient.setQueryData(keys.detail(id), context.previousDetail);
      }

      return;
    }

    queryClient.invalidateQueries({ queryKey: keys.lists() });
    if (summary) {
      queryClient.invalidateQueries({
        queryKey: summary.keys.summaries()
      });
    }
    if (id) {
      queryClient.invalidateQueries({ queryKey: keys.detail(id) });
    }
    additionalInvalidations?.(queryClient);
  }

  function onSettled(queryClient: QueryClient, id?: string): void {
    queryClient.invalidateQueries({ queryKey: keys.lists() });
    if (summary) {
      queryClient.invalidateQueries({
        queryKey: summary.keys.summaries()
      });
    }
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
    onSettled,
    setCreatedFromResponse: createOptimisticItem
      ? setCreatedFromResponse
      : undefined
  };
}
