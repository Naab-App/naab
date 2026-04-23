import { useCallback, useRef, useState } from 'react';
import type {
  AsyncRequestStatus,
  MutateCallbacks,
  UseAsyncRequestOptions
} from '@/@types/common/lib/async-request';

export type {
  AsyncRequestListenerOptions,
  UseAsyncRequestOptions
} from '@/@types/common/lib/async-request';

/**
 * One-shot / orchestrated async work with loading state.
 * Keep this for uploads/downloads, multi-step flows, or non-`FunctionReference`
 * work. For subscribed UI reads use `useQuery`; for direct Convex mutations use
 * `useMutation` or `useConvexMutationRequest`.
 */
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
