import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const STALE_TIME_DEFAULT = 1000 * 60 * 5;
const GC_TIME_DEFAULT = 1000 * 60 * 30;

export function getContext() {
  return {
    queryClient: getQueryClient()
  };
}

let queryClient: QueryClient | null = null;

function getQueryClient() {
  if (queryClient) {
    return queryClient;
  }

  queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_DEFAULT,
        gcTime: GC_TIME_DEFAULT,
        refetchOnWindowFocus: false,
        refetchOnReconnect: 'always',
        retry: 1,
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000)
      },
      mutations: {
        retry: 1,
        retryDelay: 1000
      }
    }
  });

  return queryClient;
}

export function Provider({
  children,
  queryClient
}: {
  children: React.ReactNode;
  queryClient: QueryClient;
}) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
