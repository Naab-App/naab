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

export type InfiniteData<T> = {
  pages: T[];
  pageParams: unknown[];
};

function keyString(key: QueryKey): string {
  return JSON.stringify(key);
}

const cache = new Map<string, unknown>();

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

export type InvalidateQueriesFilter = {
  queryKey?: QueryKey;
  exact?: boolean;
  refetchType?: 'active' | 'all' | 'none' | 'inactive' | (string & {});
  predicate?: (q: { queryKey: QueryKey }) => boolean;
  type?: string;
};

type QueryClientType = {
  invalidateQueries: (_filter?: InvalidateQueriesFilter) => Promise<void>;
  getQueryData: <T>(key: QueryKey, filters?: { exact?: boolean }) => T | undefined;
  getQueriesData: <T>(
    filter:
      | { queryKey: QueryKey; exact?: boolean }
      | { predicate: (q: { queryKey: QueryKey }) => boolean }
  ) => [QueryKey, T | undefined][];
  setQueryData: <T>(
    key: QueryKey,
    value: T | ((old: T | undefined) => T | undefined)
  ) => void;
  setQueriesData: <T>(options: { queryKey: QueryKey; exact?: boolean } | { predicate: (q: { queryKey: QueryKey }) => boolean }, updater: (old: T | undefined) => T | undefined) => void;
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
  prefetchQuery: <T>(opts: { queryKey: QueryKey; queryFn: () => Promise<T> }) => Promise<T>;
  prefetchInfiniteQuery: (_opts: unknown) => Promise<void>;
  ensureQueryData: <T>(opts: { queryKey: QueryKey; queryFn: () => Promise<T> }) => Promise<T>;
  refetchQueries: (filter?: InvalidateQueriesFilter) => Promise<void>;
  getQueryState: (key: QueryKey) => { status: string; data?: unknown } | undefined;
  clear: () => void;
};

function createQueryClient(): QueryClientType {
  return {
    invalidateQueries: async () => {},
    getQueryData: <T>(key: QueryKey, filters?: { exact?: boolean }) => {
      if (filters?.exact === false) {
        for (const k of Array.from(cache.keys())) {
          const qk = JSON.parse(k) as QueryKey;
          if (queryKeyPrefixMatch(qk, key)) {
            return cache.get(k) as T | undefined;
          }
        }
        return undefined;
      }
      return cache.get(keyString(key)) as T | undefined;
    },
    setQueryData: <T>(key: QueryKey, value: T | ((old: T | undefined) => T | undefined)) => {
      const k = keyString(key);
      const prev = cache.get(k) as T | undefined;
      const next = typeof value === 'function' ? (value as (p: T | undefined) => T | undefined)(prev) : value;
      if (next === undefined) {
        cache.delete(k);
      } else {
        cache.set(k, next);
      }
    },
    setQueriesData: <T>(
      filter: { queryKey: QueryKey; exact?: boolean } | { predicate: (q: { queryKey: QueryKey }) => boolean },
      updater: (old: T | undefined) => T | undefined
    ) => {
      if ('predicate' in filter) {
        for (const k of Array.from(cache.keys())) {
          const qk = JSON.parse(k) as QueryKey;
          if (filter.predicate({ queryKey: qk })) {
            const old = cache.get(k) as T | undefined;
            const next = updater(old);
            if (next !== undefined) {
              cache.set(k, next);
            }
          }
        }
        return;
      }
      for (const k of Array.from(cache.keys())) {
        const qk = JSON.parse(k) as QueryKey;
        if (queryKeyPrefixMatch(qk, filter.queryKey)) {
          const old = cache.get(k) as T | undefined;
          const next = updater(old);
          if (next !== undefined) {
            cache.set(k, next);
          }
        }
      }
    },
    removeQueries: (filter) => {
      if (!filter?.queryKey && !filter?.predicate) {
        cache.clear();
        return;
      }
      if (filter?.queryKey) {
        if (filter.exact === true) {
          cache.delete(keyString(filter.queryKey));
        } else {
          for (const k of Array.from(cache.keys())) {
            const qk = JSON.parse(k) as QueryKey;
            if (queryKeyPrefixMatch(qk, filter.queryKey!)) {
              cache.delete(k);
            }
          }
        }
        return;
      }
      for (const k of Array.from(cache.keys())) {
        const qk = JSON.parse(k) as QueryKey;
        if (filter?.predicate?.({ queryKey: qk })) {
          cache.delete(k);
        }
      }
    },
    cancelQueries: async (_filter) => {},
    getQueryCache: () => ({
      findAll: (filter) => {
        const out: Array<{
          queryKey: QueryKey;
          state: { data: unknown; dataUpdatedAt: number };
        }> = [];
        if (filter?.predicate) {
          for (const k of Array.from(cache.keys())) {
            const qk = JSON.parse(k) as QueryKey;
            if (filter.predicate({ queryKey: qk })) {
              out.push({
                queryKey: qk,
                state: { data: cache.get(k), dataUpdatedAt: Date.now() }
              });
            }
          }
          return out;
        }
        if (filter?.queryKey) {
          if (filter.exact === true) {
            if (cache.has(keyString(filter.queryKey))) {
              return [
                {
                  queryKey: filter.queryKey,
                  state: {
                    data: cache.get(keyString(filter.queryKey)),
                    dataUpdatedAt: Date.now()
                  }
                }
              ];
            }
            return [];
          }
          for (const k of Array.from(cache.keys())) {
            const qk = JSON.parse(k) as QueryKey;
            if (queryKeyPrefixMatch(qk, filter.queryKey!)) {
              out.push({
                queryKey: qk,
                state: { data: cache.get(k), dataUpdatedAt: Date.now() }
              });
            }
          }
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
      if ('predicate' in filter) {
        for (const k of Array.from(cache.keys())) {
          const qk = JSON.parse(k) as QueryKey;
          if (filter.predicate({ queryKey: qk })) {
            out.push([qk, cache.get(k) as T | undefined]);
          }
        }
        return out;
      }
      for (const k of Array.from(cache.keys())) {
        const qk = JSON.parse(k) as QueryKey;
        if (queryKeyPrefixMatch(qk, filter.queryKey)) {
          if (filter.exact && keyString(qk) !== keyString(filter.queryKey)) {
            continue;
          }
          out.push([qk, cache.get(k) as T | undefined]);
        }
      }
      return out;
    },
    fetchQuery: async <T>(opts: { queryKey: QueryKey; queryFn: () => Promise<T> }) => {
      const d = await opts.queryFn();
      cache.set(keyString(opts.queryKey), d);
      return d;
    },
    prefetchQuery: async <T>(opts: { queryKey: QueryKey; queryFn: () => Promise<T> }) => {
      const d = await opts.queryFn();
      cache.set(keyString(opts.queryKey), d);
      return d;
    },
    prefetchInfiniteQuery: async () => {},
    ensureQueryData: async <T>(opts: { queryKey: QueryKey; queryFn: () => Promise<T> }) => {
      const d = await opts.queryFn();
      cache.set(keyString(opts.queryKey), d);
      return d;
    },
    refetchQueries: async () => {},
    getQueryState: (key) => {
      if (!cache.has(keyString(key))) {
        return undefined;
      }
      return { status: 'success', data: cache.get(keyString(key)) };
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

export type UseQueryResult<TData, TError = Error> = {
  data: TData | undefined;
  error: TError | null;
  isLoading: boolean;
  isFetching: boolean;
  isPending: boolean;
  isError: boolean;
  isSuccess: boolean;
  refetch: () => Promise<unknown>;
  status: 'error' | 'pending' | 'success';
  fetchStatus: 'fetching' | 'paused' | 'idle';
};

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

export type UseQueryOptions<TData, TError = Error> = QueryOptions<TData, TError>;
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
    'onMutate' | 'onSuccess' | 'onError' | 'onSettled'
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
  const [state, setState] = useState<{
    data: TData | undefined;
    error: TError | null;
    status: 'idle' | 'pending' | 'error' | 'success';
  }>({ data: undefined, error: null, status: 'idle' });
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
      setState((s) => ({ ...s, status: 'idle' }));
      return;
    }
    let cancelled = false;
    setState((s) => {
      const o = optionsRef.current;
      const ph =
        typeof o.placeholderData === 'function'
          ? (
              o.placeholderData as (
                p: TData | undefined,
                previousQuery?: unknown
              ) => TData | undefined
            )(s.data, undefined)
          : o.placeholderData;
      return {
        data: ph !== undefined ? ph : s.data,
        error: null,
        status: 'pending' as const
      };
    });
    const queryKey = optionsRef.current.queryKey;
    void queryFnRef
      .current()
      .then((data) => {
        if (cancelled || !mounted.current) return;
        setState({ data, error: null, status: 'success' });
        globalClient.setQueryData(queryKey, data);
      })
      .catch((e: TError) => {
        if (cancelled || !mounted.current) return;
        setState({ data: undefined, error: e, status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, key]);

  const refetch = useCallback(async () => {
    const data = await queryFnRef.current();
    setState({ data, error: null, status: 'success' });
    globalClient.setQueryData(options.queryKey, data);
    return { data };
  }, [options.queryKey]);

  const isLoading = state.status === 'pending';
  const isError = state.status === 'error';

  return {
    data: state.data,
    error: state.error,
    isLoading,
    isFetching: isLoading,
    isPending: isLoading,
    isError,
    isSuccess: state.status === 'success' && !isError,
    refetch,
    status: isError ? 'error' : isLoading ? 'pending' : 'success',
    fetchStatus: isLoading ? 'fetching' : 'idle'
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
      status: 'idle' | 'pending' | 'success' | 'error';
    }>
  >(() => queries.map(() => ({ data: undefined, error: null, status: 'pending' })));

  const serialized = JSON.stringify(
    queries.map((q) => [keyString(q.queryKey), q.enabled ?? true])
  );

  useEffect(() => {
    const list = options.queries;
    const initial = list.map((q) =>
      q.enabled === false
        ? { data: undefined, error: null, status: 'success' as const }
        : { data: undefined, error: null, status: 'pending' as const }
    );
    setRows(initial);
    list.forEach((q, index) => {
      if (q.enabled === false) {
        return;
      }
      void q
        .queryFn()
        .then((data) => {
          setRows((prev) => {
            const next = [...prev];
            if (next[index]) {
              next[index] = { data, error: null, status: 'success' };
            }
            return next;
          });
        })
        .catch((e: Error) => {
          setRows((prev) => {
            const next = [...prev];
            if (next[index]) {
              next[index] = { data: undefined, error: e, status: 'error' };
            }
            return next;
          });
        });
    });
  }, [serialized]);

  return rows.map((r) => ({
    data: r.data,
    isLoading: r.status === 'pending',
    isFetching: r.status === 'pending',
    isPending: r.status === 'pending',
    isError: r.status === 'error',
    error: r.error
  }));
}

export function useInfiniteQuery<TData, TPageParam = unknown>(config: {
  queryKey: QueryKey;
  queryFn: (ctx: { pageParam: TPageParam }) => Promise<TData>;
  initialPageParam: TPageParam;
  getNextPageParam: (last: TData, all: TData[], p: TPageParam) => TPageParam | undefined;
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
  const [pages, setPages] = useState<TData[]>([]);
  const [pageParams, setPageParams] = useState<TPageParam[]>([]);
  const [nextParam, setNextParam] = useState<TPageParam | undefined>(config.initialPageParam);
  const [error, setError] = useState<Error | null>(null);
  const [status, setStatus] = useState<'idle' | 'pending' | 'error' | 'success'>('idle');
  const [isFetchingNext, setIsFetchingNext] = useState(false);

  const loadInitial = useCallback(async () => {
    if (config.enabled === false) {
      return;
    }
    setStatus('pending');
    try {
      const first = await config.queryFn({ pageParam: config.initialPageParam });
      setPages([first]);
      setPageParams([config.initialPageParam]);
      setNextParam(config.getNextPageParam(first, [first], config.initialPageParam));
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
      setPages((prev) => {
        const next = [...prev, last];
        const nxp = config.getNextPageParam(last, next, p);
        setNextParam(nxp);
        return next;
      });
      setPageParams((pp) => [...pp, p]);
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
