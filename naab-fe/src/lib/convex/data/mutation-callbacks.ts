import type { AsyncRequestListenerOptions } from '@/lib/convex/hooks';

export type MutationCallbacks<
  TData,
  TVariables,
  TContext = unknown
> = AsyncRequestListenerOptions<TData, Error, TVariables, TContext>;

