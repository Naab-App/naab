import type { QueryClient } from '@tanstack/react-query';

export interface OptimisticContext<TDetail, TList> {
  previousDetail: TDetail | undefined;
  previousLists: Map<string, TList>;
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

export interface CacheUtilsConfig<TListItem> {
  keys: {
    all: readonly unknown[];
    lists: () => readonly unknown[];
    detail: (id: string) => readonly unknown[];
  };
  createOptimisticItem?: (newItem: unknown) => TListItem;
  getItemId?: (item: TListItem) => string;
}

/**
 * Saves all list queries matching the given key pattern to a Map for rollback.
 * Must be called BEFORE any mutations to capture the original state.
 */
function saveAllListQueries<TList>(
  queryClient: QueryClient,
  listsKey: readonly unknown[]
): Map<string, TList> {
  const allListQueries = queryClient.getQueriesData<TList>({
    queryKey: listsKey
  });

  return new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data as TList])
  );
}

/**
 * Restores all list queries from a previously saved Map.
 * Used for rollback on error.
 */
function restoreAllListQueries<TList>(
  queryClient: QueryClient,
  previousLists: Map<string, TList>
): void {
  for (const [keyStr, data] of previousLists) {
    const key = JSON.parse(keyStr) as readonly unknown[];
    queryClient.setQueryData(key, data);
  }
}

export function createCacheUtils<
  TDetail,
  TList extends PaginatedListResponse<TListItem>,
  TCreate,
  TUpdate,
  TListItem = TList extends PaginatedListResponse<infer U> ? U : never
>(config: CacheUtilsConfig<TListItem>) {
  const {
    keys,
    createOptimisticItem,
    getItemId = (item: TListItem) => (item as { id: string }).id
  } = config;

  async function onMutateCreate(
    queryClient: QueryClient,
    newItem: TCreate
  ): Promise<OptimisticContext<TDetail, TList>> {
    await queryClient.cancelQueries({ queryKey: keys.lists() });

    // Save ALL list queries BEFORE mutation
    const previousLists = saveAllListQueries<TList>(queryClient, keys.lists());

    // If createOptimisticItem is provided, add the item optimistically
    if (createOptimisticItem) {
      const optimisticItem = createOptimisticItem(newItem);
      queryClient.setQueriesData<TList>({ queryKey: keys.lists() }, (old) => {
        if (!old) return old;
        return {
          ...old,
          data: [optimisticItem, ...old.data],
          meta: {
            ...old.meta,
            total: old.meta.total + 1
          }
        } as TList;
      });
    }

    return { previousDetail: undefined, previousLists };
  }

  async function onMutateUpdate(
    queryClient: QueryClient,
    id: string,
    updates: Partial<TUpdate>
  ): Promise<OptimisticContext<TDetail, TList>> {
    await queryClient.cancelQueries({ queryKey: keys.detail(id) });
    await queryClient.cancelQueries({ queryKey: keys.lists() });

    const previousDetail = queryClient.getQueryData<TDetail>(keys.detail(id));

    // Save ALL list queries BEFORE mutation
    const previousLists = saveAllListQueries<TList>(queryClient, keys.lists());

    // Update detail cache
    if (previousDetail) {
      queryClient.setQueryData<TDetail>(keys.detail(id), {
        ...previousDetail,
        ...updates,
        updatedAt: new Date().toISOString()
      } as TDetail);
    }

    // Update all list caches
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

    return { previousDetail, previousLists };
  }

  async function onMutateDelete(
    queryClient: QueryClient,
    id: string
  ): Promise<OptimisticContext<TDetail, TList>> {
    await queryClient.cancelQueries({ queryKey: keys.detail(id) });
    await queryClient.cancelQueries({ queryKey: keys.lists() });

    const previousDetail = queryClient.getQueryData<TDetail>(keys.detail(id));

    // Save ALL list queries BEFORE mutation
    const previousLists = saveAllListQueries<TList>(queryClient, keys.lists());

    // Remove from all list caches
    queryClient.setQueriesData<TList>({ queryKey: keys.lists() }, (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.filter((item) => getItemId(item) !== id),
        meta: {
          ...old.meta,
          total: Math.max(0, old.meta.total - 1)
        }
      } as TList;
    });

    // Remove detail cache
    queryClient.removeQueries({ queryKey: keys.detail(id) });

    return { previousDetail, previousLists };
  }

  function onError(
    queryClient: QueryClient,
    id: string | undefined,
    context: OptimisticContext<TDetail, TList> | undefined
  ): void {
    if (context?.previousDetail && id) {
      queryClient.setQueryData(keys.detail(id), context.previousDetail);
    }
    // Restore ALL list queries from the saved Map
    if (context?.previousLists) {
      restoreAllListQueries(queryClient, context.previousLists);
    }
  }

  function onSettled(queryClient: QueryClient, id?: string): void {
    queryClient.invalidateQueries({ queryKey: keys.all });
    if (id) {
      queryClient.invalidateQueries({ queryKey: keys.detail(id) });
    }
  }

  return {
    onMutateCreate,
    onMutateUpdate,
    onMutateDelete,
    onError,
    onSettled
  };
}
