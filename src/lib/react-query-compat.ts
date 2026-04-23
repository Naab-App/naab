import { keepPreviousData } from '@/lib/domain-types/legacy-query-options';
import type { UseMutationOptions as UMO } from '@/lib/use-async-mutation';
import { useCallback, useEffect, useRef, useState } from 'react';

export {
  useAsyncMutation,
  useMutation,
  type UseMutationOptions
} from '@/lib/use-async-mutation';
export { keepPreviousData };

export type QueryKey = readonly unknown[];

export interface InfiniteData<T> {
  pages: T[];
  pageParams: unknown[];
}

type QueryStatus = 'idle' | 'pending' | 'error' | 'success';
type FetchStatus = 'fetching' | 'paused' | 'idle';

interface CacheEntry {
  data: unknown;
  dataUpdatedAt: number;
  staleTime: number;
  gcTime: number;
  gcDeadline: number;
  promise?: Promise<unknown>;
}

const DEFAULT_STALE_TIME = 0;
const DEFAULT_GC_TIME = 1000 * 60 * 30;

function keyString(key: QueryKey): string {
  return JSON.stringify(key);
}

const cache = new Map<string, CacheEntry>();

function normalizeDuration(
  value: number | undefined,
  fallback: number
): number {
  if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
    return fallback;
  }

  return value;
}

function createGcDeadline(gcTime: number, now = Date.now()): number {
  if (!Number.isFinite(gcTime)) {
    return Number.POSITIVE_INFINITY;
  }

  return now + gcTime;
}

function getMatchingEntries(
  filter?:
    | {
        queryKey?: QueryKey;
        exact?: boolean;
        predicate?: (q: { queryKey: QueryKey }) => boolean;
      }
    | InvalidateQueriesFilter
): Array<{
  cacheKey: string;
  entry: CacheEntry;
  queryKey: QueryKey;
}> {
  const now = Date.now();
  const out: Array<{
    cacheKey: string;
    entry: CacheEntry;
    queryKey: QueryKey;
  }> = [];

  for (const [cacheKey, entry] of Array.from(cache.entries())) {
    if (Number.isFinite(entry.gcDeadline) && now >= entry.gcDeadline) {
      cache.delete(cacheKey);
      continue;
    }

    const queryKey = JSON.parse(cacheKey) as QueryKey;

    if (filter?.predicate && !filter.predicate({ queryKey })) {
      continue;
    }

    if (filter?.queryKey) {
      const isExactMatch = keyString(queryKey) === keyString(filter.queryKey);

      if (filter.exact === true && !isExactMatch) {
        continue;
      }

      if (
        filter.exact !== true &&
        !queryKeyPrefixMatch(queryKey, filter.queryKey)
      ) {
        continue;
      }
    }

    out.push({ cacheKey, entry, queryKey });
  }

  return out;
}

function getCacheEntry(
  key: QueryKey,
  options?: { gcTime?: number; touch?: boolean }
): CacheEntry | undefined {
  const cacheKey = keyString(key);
  const entry = cache.get(cacheKey);

  if (!entry) {
    return undefined;
  }

  if (Number.isFinite(entry.gcDeadline) && Date.now() >= entry.gcDeadline) {
    cache.delete(cacheKey);

    return undefined;
  }

  if (options?.touch !== false) {
    const gcTime = normalizeDuration(
      options?.gcTime ?? entry.gcTime,
      entry.gcTime
    );
    entry.gcTime = gcTime;
    entry.gcDeadline = createGcDeadline(gcTime);
  }

  return entry;
}

function setCacheEntry(
  key: QueryKey,
  data: unknown,
  options?: { staleTime?: number; gcTime?: number }
): CacheEntry {
  const cacheKey = keyString(key);
  const previous = getCacheEntry(key, { touch: false });
  const now = Date.now();
  const staleTime = normalizeDuration(
    options?.staleTime ?? previous?.staleTime,
    DEFAULT_STALE_TIME
  );
  const gcTime = normalizeDuration(
    options?.gcTime ?? previous?.gcTime,
    DEFAULT_GC_TIME
  );
  const next: CacheEntry = {
    data,
    dataUpdatedAt: now,
    staleTime,
    gcTime,
    gcDeadline: createGcDeadline(gcTime, now)
  };

  cache.set(cacheKey, next);

  return next;
}

function updateCacheEntry(
  key: QueryKey,
  updater: (entry: CacheEntry) => CacheEntry | undefined
) {
  const cacheKey = keyString(key);
  const entry =
    getCacheEntry(key, { touch: false }) ??
    ({
      data: undefined,
      dataUpdatedAt: 0,
      staleTime: DEFAULT_STALE_TIME,
      gcTime: DEFAULT_GC_TIME,
      gcDeadline: createGcDeadline(DEFAULT_GC_TIME)
    } satisfies CacheEntry);
  const next = updater(entry);

  if (!next) {
    cache.delete(cacheKey);

    return;
  }

  cache.set(cacheKey, next);
}

function isCacheStale(
  entry: CacheEntry | undefined,
  staleTimeOverride?: number
): boolean {
  if (!entry) {
    return true;
  }

  const staleTime = normalizeDuration(
    staleTimeOverride ?? entry.staleTime,
    DEFAULT_STALE_TIME
  );

  return Date.now() - entry.dataUpdatedAt >= staleTime;
}

function resolvePlaceholderData<TData>(
  placeholderData: QueryOptions<TData>['placeholderData'],
  previousData: TData | undefined
): TData | undefined {
  if (typeof placeholderData === 'function') {
    return (
      placeholderData as (
        value: TData | undefined,
        previousQuery?: unknown
      ) => TData | undefined
    )(previousData, undefined);
  }

  return placeholderData;
}

function resolveQueryState<TData, TError = Error>(
  options: QueryOptions<TData, TError>,
  previousData?: TData
): {
  data: TData | undefined;
  error: TError | null;
  status: QueryStatus;
  fetchStatus: FetchStatus;
} {
  const entry = getCacheEntry(options.queryKey, {
    gcTime: options.gcTime
  });
  const cachedData = entry?.data as TData | undefined;
  const data =
    cachedData ?? resolvePlaceholderData(options.placeholderData, previousData);

  if (options.enabled === false) {
    return {
      data,
      error: null,
      status: data === undefined ? 'idle' : 'success',
      fetchStatus: 'idle'
    };
  }

  if (cachedData !== undefined) {
    return {
      data: cachedData,
      error: null,
      status: 'success',
      fetchStatus: 'idle'
    };
  }

  return {
    data,
    error: null,
    status: data === undefined ? 'pending' : 'success',
    fetchStatus: 'idle'
  };
}

async function runQueryWithCache<T>(opts: {
  queryKey: QueryKey;
  queryFn: () => Promise<T>;
  staleTime?: number;
  gcTime?: number;
  force?: boolean;
}): Promise<T> {
  const current = getCacheEntry(opts.queryKey, {
    gcTime: opts.gcTime
  });

  if (
    !opts.force &&
    current &&
    current.data !== undefined &&
    !isCacheStale(current, opts.staleTime)
  ) {
    return current.data as T;
  }

  if (current?.promise) {
    return current.promise as Promise<T>;
  }

  const promise = opts
    .queryFn()
    .then((data) => {
      setCacheEntry(opts.queryKey, data, {
        staleTime: opts.staleTime,
        gcTime: opts.gcTime
      });

      return data;
    })
    .finally(() => {
      const latest = getCacheEntry(opts.queryKey, {
        gcTime: opts.gcTime,
        touch: false
      });

      if (latest?.promise === promise) {
        delete latest.promise;
      }
    });

  updateCacheEntry(opts.queryKey, (entry) => ({
    ...entry,
    staleTime: normalizeDuration(
      opts.staleTime ?? entry.staleTime,
      DEFAULT_STALE_TIME
    ),
    gcTime: normalizeDuration(opts.gcTime ?? entry.gcTime, DEFAULT_GC_TIME),
    gcDeadline: createGcDeadline(
      normalizeDuration(opts.gcTime ?? entry.gcTime, DEFAULT_GC_TIME)
    ),
    promise
  }));

  return promise;
}

function queryKeyPrefixMatch(
  key: QueryKey,
  filterKey: readonly unknown[] | undefined
): boolean {
  if (!filterKey) return true;
  if (key.length < filterKey.length) return false;
  for (let i = 0; i < filterKey.length; i += 1) {
    if (key[i] !== filterKey[i]) {
      return false;
    }
  }

  return true;
}

export interface InvalidateQueriesFilter {
  queryKey?: QueryKey;
  exact?: boolean;
  refetchType?: 'active' | 'all' | 'none' | 'inactive' | (string & {});
  predicate?: (q: { queryKey: QueryKey }) => boolean;
  type?: string;
}

interface QueryClientType {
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

function createQueryClient(): QueryClientType {
  return {
    invalidateQueries: async (filter) => {
      for (const { cacheKey, entry } of getMatchingEntries(filter)) {
        cache.set(cacheKey, {
          ...entry,
          dataUpdatedAt: 0
        });
      }
    },
    getQueryData: <T>(key: QueryKey, filters?: { exact?: boolean }) => {
      if (filters?.exact === false) {
        for (const { entry } of getMatchingEntries({ queryKey: key })) {
          if (entry.data !== undefined) {
            return entry.data as T | undefined;
          }
        }

        return undefined;
      }

      return getCacheEntry(key)?.data as T | undefined;
    },
    setQueryData: <T>(
      key: QueryKey,
      value: T | ((old: T | undefined) => T | undefined)
    ) => {
      const prev = getCacheEntry(key, { touch: false })?.data as T | undefined;
      const next =
        typeof value === 'function'
          ? (value as (p: T | undefined) => T | undefined)(prev)
          : value;
      if (next === undefined) {
        cache.delete(keyString(key));
      } else {
        setCacheEntry(key, next);
      }
    },
    setQueriesData: <T>(
      filter:
        | { queryKey: QueryKey; exact?: boolean }
        | { predicate: (q: { queryKey: QueryKey }) => boolean },
      updater: (old: T | undefined) => T | undefined
    ) => {
      if ('predicate' in filter) {
        for (const { queryKey, entry } of getMatchingEntries(filter)) {
          if (filter.predicate({ queryKey })) {
            const old = entry.data as T | undefined;
            const next = updater(old);
            if (next === undefined) {
              continue;
            }
            setCacheEntry(queryKey, next, {
              staleTime: entry.staleTime,
              gcTime: entry.gcTime
            });
          }
        }

        return;
      }
      for (const { queryKey, entry } of getMatchingEntries({
        queryKey: filter.queryKey,
        exact: filter.exact
      })) {
        const old = entry.data as T | undefined;
        const next = updater(old);
        if (next === undefined) {
          continue;
        }

        setCacheEntry(queryKey, next, {
          staleTime: entry.staleTime,
          gcTime: entry.gcTime
        });
      }
    },
    removeQueries: (filter) => {
      if (!filter?.queryKey && !filter?.predicate) {
        cache.clear();

        return;
      }
      for (const { cacheKey } of getMatchingEntries(filter)) {
        cache.delete(cacheKey);
      }
    },
    cancelQueries: async (_filter) => {},
    getQueryCache: () => ({
      findAll: (filter) => {
        const out: Array<{
          queryKey: QueryKey;
          state: { data: unknown; dataUpdatedAt: number };
        }> = [];
        for (const match of getMatchingEntries(filter)) {
          out.push({
            queryKey: match.queryKey,
            state: {
              data: match.entry.data,
              dataUpdatedAt: match.entry.dataUpdatedAt
            }
          });
        }

        return out;
      }
    }),
    getQueriesData: <T>(
      filter:
        | { queryKey: QueryKey; exact?: boolean }
        | { predicate: (q: { queryKey: QueryKey }) => boolean }
    ) => {
      const out: [QueryKey, T | undefined][] = [];
      for (const match of getMatchingEntries(filter)) {
        out.push([match.queryKey, match.entry.data as T | undefined]);
      }

      return out;
    },
    fetchQuery: async <T>(opts: {
      queryKey: QueryKey;
      queryFn: () => Promise<T>;
      staleTime?: number;
      gcTime?: number;
    }) => {
      return await runQueryWithCache(opts);
    },
    prefetchQuery: async <T>(opts: {
      queryKey: QueryKey;
      queryFn: () => Promise<T>;
      staleTime?: number;
      gcTime?: number;
    }) => {
      return await runQueryWithCache(opts);
    },
    prefetchInfiniteQuery: async () => {},
    ensureQueryData: async <T>(opts: {
      queryKey: QueryKey;
      queryFn: () => Promise<T>;
      staleTime?: number;
      gcTime?: number;
    }) => {
      return await runQueryWithCache(opts);
    },
    refetchQueries: async (filter) => {
      await globalClient.invalidateQueries(filter);
    },
    getQueryState: (key) => {
      const entry = getCacheEntry(key, { touch: false });
      if (!entry || entry.data === undefined) {
        return undefined;
      }

      return { status: 'success', data: entry.data };
    },
    clear: () => {
      cache.clear();
    }
  };
}

const globalClient = createQueryClient();

export function getGlobalQueryClient(): QueryClientType {
  return globalClient;
}

export function useQueryClient(): QueryClientType {
  return globalClient;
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

type QueryOptions<TData, _TError = Error> = {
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
export type { QueryClientType as QueryClient };

/** Callbacks only (for data hooks that supply `mutationFn` internally). */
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

export function useQuery<TData, TError = Error>(
  options: QueryOptions<TData, TError>
): UseQueryResult<TData, TError> {
  const enabled = options.enabled ?? true;
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const queryFnRef = useRef(options.queryFn);
  queryFnRef.current = options.queryFn;
  const [state, setState] = useState(() => resolveQueryState(options));
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const key = keyString(options.queryKey);

  useEffect(() => {
    if (!enabled) {
      setState((previousState) =>
        resolveQueryState(optionsRef.current, previousState.data)
      );

      return;
    }
    let cancelled = false;
    const currentOptions = optionsRef.current;
    const cacheEntry = getCacheEntry(currentOptions.queryKey, {
      gcTime: currentOptions.gcTime
    });
    const cachedData = cacheEntry?.data as TData | undefined;
    const shouldRefetch =
      currentOptions.refetchOnMount === 'always' ||
      cachedData === undefined ||
      (currentOptions.refetchOnMount !== false &&
        isCacheStale(cacheEntry, currentOptions.staleTime));

    if (!shouldRefetch) {
      setState({
        data: cachedData,
        error: null,
        status: 'success',
        fetchStatus: 'idle'
      });

      return;
    }

    setState((previousState) => {
      const data =
        cachedData ??
        resolvePlaceholderData(
          currentOptions.placeholderData,
          previousState.data
        ) ??
        previousState.data;

      return {
        data,
        error: null,
        status: data === undefined ? 'pending' : 'success',
        fetchStatus: 'fetching'
      };
    });

    const queryKey = currentOptions.queryKey;
    void runQueryWithCache({
      queryKey,
      queryFn: () => queryFnRef.current(),
      staleTime: currentOptions.staleTime,
      gcTime: currentOptions.gcTime,
      force: currentOptions.refetchOnMount === 'always'
    })
      .then((data) => {
        if (cancelled || !mounted.current) return;
        setState({
          data,
          error: null,
          status: 'success',
          fetchStatus: 'idle'
        });
      })
      .catch((e: TError) => {
        if (cancelled || !mounted.current) return;
        setState((previousState) => {
          const hasData = previousState.data !== undefined;

          return {
            data: previousState.data,
            error: e,
            status: hasData ? 'success' : 'error',
            fetchStatus: 'idle'
          };
        });
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, key]);

  const refetch = useCallback(async () => {
    const data = await runQueryWithCache({
      queryKey: options.queryKey,
      queryFn: () => queryFnRef.current(),
      staleTime: options.staleTime,
      gcTime: options.gcTime,
      force: true
    });
    setState({
      data,
      error: null,
      status: 'success',
      fetchStatus: 'idle'
    });

    return { data };
  }, [options.gcTime, options.queryKey, options.staleTime]);

  const isLoading = state.status === 'pending';
  const isError = state.status === 'error';

  return {
    data: state.data,
    error: state.error,
    isLoading,
    isFetching: state.fetchStatus === 'fetching',
    isPending: isLoading,
    isError,
    isSuccess: state.status === 'success' && !isError,
    refetch,
    status: isError ? 'error' : isLoading ? 'pending' : 'success',
    fetchStatus: state.fetchStatus
  };
}

export const queryOptions = <T>(opts: QueryOptions<T>) => opts;

export function infiniteQueryOptions<TPage, TPageParam = unknown>(opts: {
  queryKey: QueryKey;
  queryFn: (ctx: { pageParam: TPageParam }) => Promise<TPage>;
  initialPageParam: TPageParam;
  getNextPageParam: (
    lastPage: TPage,
    allPages: TPage[],
    lastPageParam: TPageParam
  ) => TPageParam | undefined;
  staleTime?: number;
  gcTime?: number;
  enabled?: boolean;
}) {
  return opts;
}

export function useQueries<TData = unknown>(options: {
  queries: Array<{
    queryKey: QueryKey;
    queryFn: () => Promise<TData>;
    enabled?: boolean;
    staleTime?: number;
    gcTime?: number;
  }>;
}): Array<{
  data: TData | undefined;
  isLoading: boolean;
  isFetching: boolean;
  isPending: boolean;
  isError: boolean;
  error: Error | null;
}> {
  const { queries } = options;
  const [rows, setRows] = useState<
    Array<{
      data: TData | undefined;
      error: Error | null;
      status: QueryStatus;
      fetchStatus: FetchStatus;
    }>
  >(() =>
    queries.map((query) => {
      const entry = getCacheEntry(query.queryKey, {
        gcTime: query.gcTime
      });
      const data = entry?.data as TData | undefined;

      return {
        data,
        error: null,
        status:
          query.enabled === false
            ? data === undefined
              ? 'idle'
              : 'success'
            : data === undefined
              ? 'pending'
              : 'success',
        fetchStatus: 'idle'
      };
    })
  );

  const serialized = JSON.stringify(
    queries.map((q) => [keyString(q.queryKey), q.enabled ?? true])
  );

  useEffect(() => {
    const list = options.queries;
    const initial = list.map((q) => {
      const entry = getCacheEntry(q.queryKey, {
        gcTime: q.gcTime
      });
      const cachedData = entry?.data as TData | undefined;
      const shouldRefetch =
        q.enabled !== false &&
        (cachedData === undefined || isCacheStale(entry, q.staleTime));
      const status: QueryStatus =
        q.enabled === false
          ? cachedData === undefined
            ? 'idle'
            : 'success'
          : cachedData === undefined
            ? 'pending'
            : 'success';

      return {
        data: cachedData,
        error: null,
        status,
        fetchStatus: shouldRefetch ? ('fetching' as const) : ('idle' as const)
      };
    });
    setRows(initial);
    list.forEach((q, index) => {
      if (q.enabled === false) {
        return;
      }
      const entry = getCacheEntry(q.queryKey, {
        gcTime: q.gcTime
      });
      const cachedData = entry?.data as TData | undefined;
      const shouldRefetch =
        cachedData === undefined || isCacheStale(entry, q.staleTime);

      if (!shouldRefetch) {
        return;
      }

      void runQueryWithCache({
        queryKey: q.queryKey,
        queryFn: q.queryFn,
        staleTime: q.staleTime,
        gcTime: q.gcTime
      })
        .then((data) => {
          setRows((prev) => {
            const next = [...prev];
            if (next[index]) {
              next[index] = {
                data,
                error: null,
                status: 'success',
                fetchStatus: 'idle'
              };
            }

            return next;
          });
        })
        .catch((e: Error) => {
          setRows((prev) => {
            const next = [...prev];
            if (next[index]) {
              const hasData = next[index].data !== undefined;
              next[index] = {
                data: next[index].data,
                error: e,
                status: hasData ? 'success' : 'error',
                fetchStatus: 'idle'
              };
            }

            return next;
          });
        });
    });
  }, [serialized]);

  return rows.map((r) => ({
    data: r.data,
    isLoading: r.status === 'pending',
    isFetching: r.fetchStatus === 'fetching',
    isPending: r.status === 'pending',
    isError: r.status === 'error',
    error: r.error
  }));
}

export function useInfiniteQuery<TData, TPageParam = unknown>(config: {
  queryKey: QueryKey;
  queryFn: (ctx: { pageParam: TPageParam }) => Promise<TData>;
  initialPageParam: TPageParam;
  getNextPageParam: (
    last: TData,
    all: TData[],
    p: TPageParam
  ) => TPageParam | undefined;
  enabled?: boolean;
  staleTime?: number;
  gcTime?: number;
}): {
  data: InfiniteData<TData> | undefined;
  error: Error | null;
  isLoading: boolean;
  isFetching: boolean;
  isPending: boolean;
  isError: boolean;
  fetchNextPage: () => Promise<unknown>;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  refetch: () => Promise<unknown>;
} {
  const initialCachedData = getCacheEntry(config.queryKey, {
    gcTime: config.gcTime
  })?.data as InfiniteData<TData> | undefined;
  const [pages, setPages] = useState<TData[]>(initialCachedData?.pages ?? []);
  const [pageParams, setPageParams] = useState<TPageParam[]>(
    (initialCachedData?.pageParams as TPageParam[] | undefined) ?? []
  );
  const [nextParam, setNextParam] = useState<TPageParam | undefined>(
    config.initialPageParam
  );
  const [error, setError] = useState<Error | null>(null);
  const [status, setStatus] = useState<QueryStatus>(
    initialCachedData?.pages.length ? 'success' : 'idle'
  );
  const [isFetchingNext, setIsFetchingNext] = useState(false);

  const loadInitial = useCallback(async () => {
    if (config.enabled === false) {
      return;
    }
    const cachedData = getCacheEntry(config.queryKey, {
      gcTime: config.gcTime
    })?.data as InfiniteData<TData> | undefined;

    if (cachedData?.pages.length) {
      const cachedPageParams =
        (cachedData.pageParams as TPageParam[] | undefined) ?? [];
      const lastPage = cachedData.pages[cachedData.pages.length - 1];
      const lastPageParam =
        cachedPageParams[cachedPageParams.length - 1] ??
        config.initialPageParam;

      setPages(cachedData.pages);
      setPageParams(cachedPageParams);
      setNextParam(
        config.getNextPageParam(lastPage, cachedData.pages, lastPageParam)
      );
      setStatus('success');

      return;
    }
    setStatus('pending');
    try {
      const first = await config.queryFn({
        pageParam: config.initialPageParam
      });
      setPages([first]);
      setPageParams([config.initialPageParam]);
      setNextParam(
        config.getNextPageParam(first, [first], config.initialPageParam)
      );
      setCacheEntry(
        config.queryKey,
        {
          pages: [first],
          pageParams: [config.initialPageParam]
        } satisfies InfiniteData<TData>,
        {
          staleTime: config.staleTime,
          gcTime: config.gcTime
        }
      );
      setStatus('success');
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
      setStatus('error');
    }
  }, [config]);

  useEffect(() => {
    void loadInitial();
  }, [keyString(config.queryKey), config.enabled, loadInitial]);

  const fetchNextPage = useCallback(async () => {
    if (nextParam === undefined) {
      return;
    }
    setIsFetchingNext(true);
    try {
      const p = nextParam;
      const last = await config.queryFn({ pageParam: p });
      setPageParams((prevPageParams) => {
        const nextPageParams = [...prevPageParams, p];

        setPages((prevPages) => {
          const nextPages = [...prevPages, last];
          setCacheEntry(
            config.queryKey,
            {
              pages: nextPages,
              pageParams: nextPageParams
            } satisfies InfiniteData<TData>,
            {
              staleTime: config.staleTime,
              gcTime: config.gcTime
            }
          );
          const nxp = config.getNextPageParam(last, nextPages, p);
          setNextParam(nxp);

          return nextPages;
        });

        return nextPageParams;
      });
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setIsFetchingNext(false);
    }
  }, [config, nextParam]);

  const isLoading = status === 'pending';
  const hasNext = nextParam !== undefined;

  return {
    data: pages.length ? { pages, pageParams } : undefined,
    error,
    isLoading,
    isFetching: isLoading || isFetchingNext,
    isPending: isLoading,
    isError: Boolean(error),
    fetchNextPage,
    hasNextPage: hasNext,
    isFetchingNextPage: isFetchingNext,
    refetch: loadInitial
  };
}
