import { type QueryClient } from '@tanstack/react-query';

type PrefetchQueryArg = Parameters<QueryClient['prefetchQuery']>[0];

export function prefetchQuery(
  queryClient: QueryClient,
  options: unknown
): void {
  void queryClient
    .prefetchQuery(options as PrefetchQueryArg)
    .catch(() => undefined);
}
