/* eslint-disable @typescript-eslint/no-explicit-any -- Placeholder callbacks follow TanStack Query's per-hook Query generics */
import type { QueryClient, QueryKey } from '@/lib/react-query-compat';

type PlaceholderDataResolver<TData> =
  | TData
  | ((previousData: TData | undefined, previousQuery: any) => TData | undefined)
  | undefined;

function resolvePlaceholderData<TData>(
  placeholderData: PlaceholderDataResolver<TData>,
  previousData: TData | undefined,
  previousQuery: any
): TData | undefined {
  if (typeof placeholderData === 'function') {
    const placeholderDataFn = placeholderData as (
      previousData: TData | undefined,
      previousQuery: any
    ) => TData | undefined;

    return placeholderDataFn(previousData, previousQuery);
  }

  return placeholderData ?? previousData;
}

function getLatestCachedQueryData<TData>(
  queryClient: QueryClient,
  queryKey: QueryKey
): TData | undefined {
  let latestData: TData | undefined;
  let latestUpdatedAt = 0;

  for (const query of queryClient.getQueryCache().findAll({ queryKey })) {
    const queryData = query.state.data as TData | undefined;

    if (typeof queryData === 'undefined') {
      continue;
    }

    if (query.state.dataUpdatedAt >= latestUpdatedAt) {
      latestData = queryData;
      latestUpdatedAt = query.state.dataUpdatedAt;
    }
  }

  return latestData;
}

export function createCachedListPlaceholderData<TData>(
  queryClient: QueryClient,
  listKey: QueryKey,
  placeholderData?: PlaceholderDataResolver<TData>
) {
  return (
    previousData: TData | undefined,
    previousQuery: any
  ): TData | undefined =>
    resolvePlaceholderData(placeholderData, previousData, previousQuery) ??
    getLatestCachedQueryData<TData>(queryClient, listKey);
}
