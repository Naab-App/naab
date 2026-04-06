import { type ReactNode } from 'react';
import { GC_TIME, STALE_TIME } from '@/api/common/constants';
import { trackQueryPerformance } from '@/integrations/sentry/metrics';
import { registerQueryClient } from '@/lib/logout';
import type { Query, QueryCacheNotifyEvent } from '@tanstack/query-core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

interface ProviderProps {
  children: ReactNode;
}

const MAX_AGE_MS = GC_TIME.LONG;

function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false;

  if (error && typeof error === 'object' && 'status' in error) {
    const status = (error as { status: number }).status;
    if (status === 429) return true;
    if (status >= 400 && status < 500) return false;
  }

  if (error && typeof error === 'object' && 'isNetworkError' in error) {
    return true;
  }

  return true;
}

const SLOW_QUERY_METRICS_THRESHOLD_MS = 2000;

const queryFetchStartByQuery = new WeakMap<Query, number>();

function summarizeQueryKeyForMetrics(queryKey: readonly unknown[]): string {
  if (queryKey.length === 0) {
    return 'empty';
  }
  const head = queryKey[0];
  if (typeof head === 'string') {
    const tail = queryKey.length > 1 ? `+${queryKey.length - 1}` : '';
    const base = `${head}${tail}`;

    return base.length > 64 ? `${base.slice(0, 61)}...` : base;
  }

  return 'complex';
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: STALE_TIME.DEFAULT,
      gcTime: MAX_AGE_MS,
      refetchOnWindowFocus: false,
      refetchOnReconnect: 'always',
      retry: shouldRetryQuery,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000)
    },
    mutations: {
      retry: 0
    }
  }
});

queryClient.getQueryCache().subscribe((event: QueryCacheNotifyEvent) => {
  if (event.type !== 'updated') {
    return;
  }
  const query = event.query;
  if (query.state.fetchStatus === 'fetching') {
    queryFetchStartByQuery.set(query, performance.now());

    return;
  }
  if (query.state.fetchStatus !== 'idle') {
    return;
  }
  const start = queryFetchStartByQuery.get(query);
  if (start === undefined) {
    return;
  }
  queryFetchStartByQuery.delete(query);
  const durationMs = performance.now() - start;
  if (durationMs < SLOW_QUERY_METRICS_THRESHOLD_MS) {
    return;
  }
  const status: 'success' | 'error' =
    query.state.status === 'error' ? 'error' : 'success';
  trackQueryPerformance(
    summarizeQueryKeyForMetrics(query.queryKey),
    durationMs,
    status
  );
});

registerQueryClient(queryClient);

export function Provider(props: ProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      {props.children}
    </QueryClientProvider>
  );
}
