import type {
  AsyncRequestListenerOptions,
  UseAsyncRequestOptions
} from '@/lib/convex/hooks';

export type MutationCallbacks<
  TData,
  TVariables,
  TContext = unknown
> = AsyncRequestListenerOptions<TData, Error, TVariables, TContext>;

export function withMutationCallbacks<TData, TVariables, TContext = unknown>(
  request: UseAsyncRequestOptions<
    TData,
    Error,
    TVariables,
    TContext
  >['request'],
  callbacks?: MutationCallbacks<TData, TVariables, TContext>
): UseAsyncRequestOptions<TData, Error, TVariables, TContext> {
  return {
    request,
    ...callbacks
  };
}
