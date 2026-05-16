import { useCallback, useMemo, useRef, useState } from 'react';
import type {
  AsyncRequestStatus,
  MutateCallbacks,
  UseAsyncRequestOptions
} from '@/@types/common/lib/async-request';
import {
  rememberMutationResultForConvexCacheReplay,
  syncMutationResultToMatchingConvexCache
} from '@/lib/convex/cache-updates';
import {
  convexQueryClient,
  queryClient as globalQueryClient
} from '@/lib/convex/client';
import type { UnbrandConvexIds } from '@/lib/convex/ids';
import {
  useMutation as baseUseMutation,
  useQuery as baseUseQuery
} from 'convex/react';
import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType
} from 'convex/server';

export type {
  AsyncRequestListenerOptions,
  UseAsyncRequestOptions
} from '@/@types/common/lib/async-request';

type EmptyObject = Record<string, never>;

type LooseOptionalRestArgsOrSkip<Query extends FunctionReference<'query'>> =
  FunctionArgs<Query> extends EmptyObject
    ? [args?: UnbrandConvexIds<FunctionArgs<Query>> | EmptyObject | 'skip']
    : [args: UnbrandConvexIds<FunctionArgs<Query>> | 'skip'];

export function useQuery<Query extends FunctionReference<'query'>>(
  query: Query,
  ...args: LooseOptionalRestArgsOrSkip<Query>
): Query['_returnType'] | undefined {
  return baseUseQuery(
    query,
    args[0] as 'skip' | FunctionArgs<Query> | undefined
  ) as Query['_returnType'] | undefined;
}

export interface ReactMutationLoose<
  Mutation extends FunctionReference<'mutation'>
> {
  (
    args: UnbrandConvexIds<FunctionArgs<Mutation>>
  ): Promise<FunctionReturnType<Mutation>>;
}

function flushConvexQueryCache() {
  try {
    convexQueryClient?.onUpdate();
  } catch {
    void 0;
  }
}

function wrapMutation<M extends FunctionReference<'mutation'>>(
  m: import('convex/react').ReactMutation<M>
): ReactMutationLoose<M> {
  const wrapped = async (args: UnbrandConvexIds<FunctionArgs<M>>) => {
    const result = await m(args as FunctionArgs<M>);
    // Watch results can lag the mutation response; keep successful mutations
    // available for short replay over stale watch snapshots.
    rememberMutationResultForConvexCacheReplay(result);
    flushConvexQueryCache();
    syncMutationResultToMatchingConvexCache(globalQueryClient, result);

    return result;
  };

  return wrapped as ReactMutationLoose<M>;
}

export function useMutation<M extends FunctionReference<'mutation'>>(
  mutation: M
): ReactMutationLoose<M> {
  const m = baseUseMutation(mutation);

  return useMemo(() => wrapMutation(m), [m]);
}

export function useAsyncRequest<
  TData,
  TError = Error,
  TVariables = void,
  TContext = unknown
>(
  config: UseAsyncRequestOptions<TData, TError, TVariables, TContext>
): {
  mutate: {
    (variables: TVariables): void;
    (
      variables: TVariables,
      callbacks: MutateCallbacks<TData, TError, TVariables, TContext>
    ): void;
  };
  mutateAsync: {
    (variables: TVariables): Promise<TData>;
    (
      variables: TVariables,
      callbacks: MutateCallbacks<TData, TError, TVariables, TContext>
    ): Promise<TData>;
  };
  isPending: boolean;
  isError: boolean;
  isSuccess: boolean;
  data: TData | undefined;
  error: TError | null;
  status: AsyncRequestStatus;
  reset: () => void;
} {
  const [status, setStatus] = useState<AsyncRequestStatus>('idle');
  const [data, setData] = useState<TData | undefined>(undefined);
  const [error, setError] = useState<TError | null>(null);
  const configRef = useRef(config);
  configRef.current = config;

  const run = useCallback(
    async (
      variables: TVariables,
      callCallbacks?: MutateCallbacks<TData, TError, TVariables, TContext>
    ): Promise<TData> => {
      const c = configRef.current;
      setStatus('pending');
      setError(null);
      const context: TContext | undefined = undefined;
      const onSuccess =
        callCallbacks?.onSuccess !== undefined
          ? async (d: TData, v: TVariables, ctx: TContext | undefined) => {
              await c.onSuccess?.(d, v, ctx);
              await callCallbacks.onSuccess?.(d, v, ctx);
            }
          : c.onSuccess;
      const onError =
        callCallbacks?.onError !== undefined
          ? (e: TError, v: TVariables, ctx: TContext | undefined) => {
              c.onError?.(e, v, ctx);
              callCallbacks.onError?.(e, v, ctx);
            }
          : c.onError;
      const onSettled =
        callCallbacks?.onSettled !== undefined
          ? (
              d: TData | undefined,
              e: TError | null,
              v: TVariables,
              ctx: TContext | undefined
            ) => {
              c.onSettled?.(d, e, v, ctx);
              callCallbacks.onSettled?.(d, e, v, ctx);
            }
          : c.onSettled;
      try {
        const result = await c.request(variables);
        setData(result);
        setStatus('success');
        await onSuccess?.(result, variables, context);
        onSettled?.(result, null, variables, context);

        return result;
      } catch (e) {
        const err = e as TError;
        setError(err);
        setStatus('error');
        onError?.(err, variables, context);
        onSettled?.(undefined, err, variables, context);
        throw e;
      }
    },
    []
  );

  const mutate = useCallback(
    (
      variables: TVariables,
      callbacks?: MutateCallbacks<TData, TError, TVariables, TContext>
    ) => {
      void run(variables, callbacks);
    },
    [run]
  );

  const mutateAsync = useCallback(
    (
      variables: TVariables,
      callbacks?: MutateCallbacks<TData, TError, TVariables, TContext>
    ) => run(variables, callbacks),
    [run]
  );

  const reset = useCallback(() => {
    setStatus('idle');
    setData(undefined);
    setError(null);
  }, []);

  return {
    mutate,
    mutateAsync,
    isPending: status === 'pending',
    isError: status === 'error',
    isSuccess: status === 'success',
    data,
    error,
    status,
    reset
  };
}

type UseConvexMutationRequestOptions<
  TData = unknown,
  TError = Error,
  TVariables = void,
  TContext = unknown
> = Omit<
  UseAsyncRequestOptions<TData, TError, TVariables, TContext>,
  'request'
> & {
  mutation: (variables: TVariables) => Promise<TData>;
};

export function useConvexMutationRequest<
  TData,
  TError = Error,
  TVariables = void,
  TContext = unknown
>(
  config: UseConvexMutationRequestOptions<TData, TError, TVariables, TContext>
) {
  return useAsyncRequest<TData, TError, TVariables, TContext>({
    ...config,
    request: config.mutation
  });
}

interface UseRetainedQueryResultOptions<TData> {
  query: TData | undefined;
  enabled: boolean;
  keepPrevious?: boolean;
  isBaseLoading?: boolean;
}

export function useRetainedQueryResult<TData>({
  query,
  enabled,
  keepPrevious = false,
  isBaseLoading = false
}: UseRetainedQueryResultOptions<TData>): {
  data: TData | undefined;
  isLoading: boolean;
} {
  const previousDataRef = useRef<TData | undefined>(undefined);

  if (query !== undefined) {
    previousDataRef.current = query;
  }

  const data =
    query !== undefined
      ? query
      : keepPrevious
        ? previousDataRef.current
        : undefined;
  const isLoading =
    enabled && (isBaseLoading || (query === undefined && data === undefined));

  return {
    data,
    isLoading
  };
}
