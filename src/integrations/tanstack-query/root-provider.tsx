import { type ReactNode } from 'react';
import { GC_TIME, STALE_TIME } from '@/api/common/constants';
import { registerQueryClient } from '@/lib/logout';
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

registerQueryClient(queryClient);

export function Provider(props: ProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      {props.children}
    </QueryClientProvider>
  );
}
