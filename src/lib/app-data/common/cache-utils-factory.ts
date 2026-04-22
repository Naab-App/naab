import type { InfiniteData, QueryClient } from '@/lib/react-query-compat';

export interface OptimisticContext<
  TDetail,
  TList,
  TSummaryList = SummaryListResponse<unknown>
> {
  previousDetail: TDetail | undefined;
  previousLists: Map<string, TList>;
  previousSummaries?: Map<string, TSummaryList>;
  previousInfiniteSummaries?: Map<string, InfiniteData<TSummaryList>>;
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
    infiniteSummaries?: () => readonly unknown[];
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
  skipCacheInvalidation?: boolean;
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
    additionalInvalidations,
    skipCacheInvalidation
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

  function saveInfiniteSummaryQueries(
    queryClient: QueryClient
  ): Map<string, InfiniteData<TSummaryList>> | undefined {
    if (!summary?.keys.infiniteSummaries) return undefined;

    const summaryQueries = queryClient.getQueriesData<
      InfiniteData<TSummaryList>
    >({
      queryKey: summary.keys.infiniteSummaries()
    });

    return new Map(
      summaryQueries
        .filter(([, data]) => data !== undefined)
        .map(([queryKey, data]) => [
          JSON.stringify(queryKey),
          data as InfiniteData<TSummaryList>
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
      if (summary.keys.infiniteSummaries) {
        await queryClient.cancelQueries({
          queryKey: summary.keys.infiniteSummaries(),
          exact: false
        });
      }
    }
    const previousLists = saveListQueries(queryClient);
    const previousSummaries = saveSummaryQueries(queryClient);
    const previousInfiniteSummaries = saveInfiniteSummaryQueries(queryClient);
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
      if (summary.keys.infiniteSummaries) {
        queryClient.setQueriesData<InfiniteData<TSummaryList>>(
          { queryKey: summary.keys.infiniteSummaries() },
          (old) => {
            const firstPage = old?.pages[0];
            if (!old || !firstPage) return old;

            return {
              ...old,
              pages: [
                {
                  ...firstPage,
                  data: [optimisticSummary, ...firstPage.data]
                } as TSummaryList,
                ...old.pages.slice(1)
              ]
            };
          }
        );
      }
    }

    return {
      previousDetail: undefined,
      previousLists,
      previousSummaries,
      previousInfiniteSummaries,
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
      if (summary.keys.infiniteSummaries) {
        queryClient.setQueriesData<InfiniteData<TSummaryList>>(
          { queryKey: summary.keys.infiniteSummaries() },
          (old) => {
            if (!old?.pages?.length) return old;

            return {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                data: page.data.map((item) =>
                  getSummaryId(item) === tempId ? summaryItem : item
                )
              }))
            };
          }
        );
      }
    }
  }

  function setUpdatedFromResponse(
    queryClient: QueryClient,
    id: string,
    data: TDetail
  ): void {
    queryClient.setQueryData<TDetail>(keys.detail(id), data);
    queryClient.setQueriesData<TList>({ queryKey: keys.lists() }, (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((item) =>
          getItemId(item) === id ? (data as unknown as TListItem) : item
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
              getSummaryId(item) === id ? summaryItem : item
            )
          } as TSummaryList;
        }
      );
      if (summary.keys.infiniteSummaries) {
        queryClient.setQueriesData<InfiniteData<TSummaryList>>(
          { queryKey: summary.keys.infiniteSummaries() },
          (old) => {
            if (!old?.pages?.length) return old;

            return {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                data: page.data.map((item) =>
                  getSummaryId(item) === id ? summaryItem : item
                )
              }))
            };
          }
        );
      }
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
      if (summary.keys.infiniteSummaries) {
        await queryClient.cancelQueries({
          queryKey: summary.keys.infiniteSummaries(),
          exact: false
        });
      }
    }
    const previousLists = saveListQueries(queryClient);
    const previousSummaries = saveSummaryQueries(queryClient);
    const previousInfiniteSummaries = saveInfiniteSummaryQueries(queryClient);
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
      if (summary.keys.infiniteSummaries) {
        queryClient.setQueriesData<InfiniteData<TSummaryList>>(
          { queryKey: summary.keys.infiniteSummaries() },
          (old) => {
            if (!old?.pages?.length) return old;

            return {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                data: page.data.map((item) =>
                  getSummaryId(item) === id
                    ? summary.updateSummaryItem
                      ? summary.updateSummaryItem(item, updates)
                      : { ...item, ...updates }
                    : item
                )
              }))
            };
          }
        );
      }
    }

    return {
      previousDetail,
      previousLists,
      previousSummaries,
      previousInfiniteSummaries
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
      if (summary.keys.infiniteSummaries) {
        await queryClient.cancelQueries({
          queryKey: summary.keys.infiniteSummaries(),
          exact: false
        });
      }
    }
    const previousLists = saveListQueries(queryClient);
    const previousSummaries = saveSummaryQueries(queryClient);
    const previousInfiniteSummaries = saveInfiniteSummaryQueries(queryClient);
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
      if (summary.keys.infiniteSummaries) {
        queryClient.setQueriesData<InfiniteData<TSummaryList>>(
          { queryKey: summary.keys.infiniteSummaries() },
          (old) => {
            if (!old?.pages?.length) return old;

            return {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                data: page.data.filter((item) => getSummaryId(item) !== id)
              }))
            };
          }
        );
      }
    }
    queryClient.removeQueries({ queryKey: keys.detail(id) });

    return {
      previousDetail,
      previousLists,
      previousSummaries,
      previousInfiniteSummaries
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
      restoreQueriesFromMap(queryClient, context.previousInfiniteSummaries);

      if (id && context.previousDetail) {
        queryClient.setQueryData(keys.detail(id), context.previousDetail);
      }

      return;
    }

    if (!skipCacheInvalidation) {
      queryClient.invalidateQueries({ queryKey: keys.lists() });
      if (summary) {
        queryClient.invalidateQueries({
          queryKey: summary.keys.summaries()
        });
        if (summary.keys.infiniteSummaries) {
          queryClient.invalidateQueries({
            queryKey: summary.keys.infiniteSummaries()
          });
        }
      }
      if (id) {
        queryClient.invalidateQueries({ queryKey: keys.detail(id) });
      }
    }
    additionalInvalidations?.(queryClient);
  }

  function onSettled(queryClient: QueryClient, id?: string): void {
    if (!skipCacheInvalidation) {
      queryClient.invalidateQueries({ queryKey: keys.lists() });
      if (summary) {
        queryClient.invalidateQueries({
          queryKey: summary.keys.summaries()
        });
        if (summary.keys.infiniteSummaries) {
          queryClient.invalidateQueries({
            queryKey: summary.keys.infiniteSummaries()
          });
        }
      }
      if (id) {
        queryClient.invalidateQueries({ queryKey: keys.detail(id) });
      }
    }
    additionalInvalidations?.(queryClient);
  }

  return {
    onMutateCreate,
    onMutateUpdate,
    onMutateDelete,
    onError,
    onSettled,
    setUpdatedFromResponse,
    setCreatedFromResponse: createOptimisticItem
      ? setCreatedFromResponse
      : undefined
  };
}
