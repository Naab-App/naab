import type { UseMutationOptions as UMO } from '@/lib/convex/mutation-state';

export type QueryKey = readonly unknown[];

export interface InfiniteData<T> {
  pages: T[];
  pageParams: unknown[];
}

export type QueryStatus = 'idle' | 'pending' | 'error' | 'success';

export type FetchStatus = 'fetching' | 'paused' | 'idle';

export interface CacheEntry {
  data: unknown;
  dataUpdatedAt: number;
  staleTime: number;
  gcTime: number;
  gcDeadline: number;
  promise?: Promise<unknown>;
}

export interface InvalidateQueriesFilter {
  queryKey?: QueryKey;
  exact?: boolean;
  refetchType?: 'active' | 'all' | 'none' | 'inactive' | (string & {});
  predicate?: (q: { queryKey: QueryKey }) => boolean;
  type?: string;
}

export interface QueryClientType {
  invalidateQueries: (_filter?: InvalidateQueriesFilter) => Promise<void>;
  getQueryData: <T>(
    key: QueryKey,
    filters?: { exact?: boolean }
  ) => T | undefined;
  getQueriesData: <T>(
    filter:
      | { queryKey: QueryKey; exact?: boolean }
      | { predicate: (q: { queryKey: QueryKey }) => boolean }
  ) => [QueryKey, T | undefined][];
  setQueryData: <T>(
    key: QueryKey,
    value: T | ((old: T | undefined) => T | undefined)
  ) => void;
  setQueriesData: <T>(
    options:
      | { queryKey: QueryKey; exact?: boolean }
      | { predicate: (q: { queryKey: QueryKey }) => boolean },
    updater: (old: T | undefined) => T | undefined
  ) => void;
  removeQueries: (filter?: InvalidateQueriesFilter) => void;
  cancelQueries: (filter?: InvalidateQueriesFilter) => Promise<void>;
  getQueryCache: () => {
    findAll: (filter?: {
      queryKey?: QueryKey;
      exact?: boolean;
      predicate?: (q: { queryKey: QueryKey }) => boolean;
    }) => Array<{
      queryKey: QueryKey;
      state: { data: unknown; dataUpdatedAt: number };
    }>;
  };
  fetchQuery: <T>(opts: {
    queryKey: QueryKey;
    queryFn: () => Promise<T>;
    staleTime?: number;
    gcTime?: number;
    retry?: boolean | number;
  }) => Promise<T>;
  prefetchQuery: <T>(opts: {
    queryKey: QueryKey;
    queryFn: () => Promise<T>;
    staleTime?: number;
    gcTime?: number;
  }) => Promise<T>;
  prefetchInfiniteQuery: (_opts: unknown) => Promise<void>;
  ensureQueryData: <T>(opts: {
    queryKey: QueryKey;
    queryFn: () => Promise<T>;
    staleTime?: number;
    gcTime?: number;
  }) => Promise<T>;
  refetchQueries: (filter?: InvalidateQueriesFilter) => Promise<void>;
  getQueryState: (
    key: QueryKey
  ) => { status: string; data?: unknown } | undefined;
  clear: () => void;
}

export interface UseQueryResult<TData, TError = Error> {
  data: TData | undefined;
  error: TError | null;
  isLoading: boolean;
  isFetching: boolean;
  isPending: boolean;
  isError: boolean;
  isSuccess: boolean;
  refetch: () => Promise<unknown>;
  status: 'error' | 'pending' | 'success';
  fetchStatus: FetchStatus;
}

export type QueryOptions<TData, _TError = Error> = {
  queryKey: QueryKey;
  queryFn: () => Promise<TData>;
  enabled?: boolean;
  staleTime?: number;
  gcTime?: number;
  retry?: boolean | number;
  refetchOnWindowFocus?: boolean;
  refetchOnMount?: boolean | 'always';
  /**
   * Second argument matches TanStack's previous-query / placeholder helper
   * (ignored by this minimal client).
   */
  placeholderData?:
    | TData
    | ((
        previousData: TData | undefined,
        previousQuery?: unknown
      ) => TData | undefined);
} & Record<string, unknown>;

export type UseQueryOptions<TData, TError = Error> = QueryOptions<
  TData,
  TError
>;

export type MutationListenerOptions<
  TData,
  TError = Error,
  TVariables = void,
  TContext = unknown
> = Partial<
  Pick<
    UMO<TData, TError, TVariables, TContext>,
    'onSuccess' | 'onError' | 'onSettled'
  >
>;
