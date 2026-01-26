import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const STALE_TIME_DEFAULT = Infinity;
const GC_TIME_DEFAULT = Infinity;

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

interface ProviderProps {
  children: React.ReactNode;
  queryClient: QueryClient;
}

export function Provider(props: ProviderProps) {
  return (
    <QueryClientProvider client={props.queryClient}>
      {props.children}
    </QueryClientProvider>
  );
}
