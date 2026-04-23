import { useCallback, useRef, useState } from 'react';
import type {
  AsyncRequestStatus,
  MutateCallbacks,
  UseAsyncRequestOptions
} from '@/@types/common/lib/async-request';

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

/**
 * Direct Convex mutation wrapper with the same state contract as `useAsyncRequest`.
 * Use this when a hook can call a single Convex `useMutation(...)` function directly.
 */
export function useConvexMutationRequest<
  TData,
  TError = Error,
  TVariables = void,
  TContext = unknown
>(
  config: UseConvexMutationRequestOptions<TData, TError, TVariables, TContext>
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
        const result = await c.mutation(variables);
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
