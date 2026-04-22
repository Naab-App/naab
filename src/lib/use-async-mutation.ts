import { useCallback, useRef, useState } from 'react';

type MutationStatus = 'idle' | 'pending' | 'error' | 'success';

/** TanStack Query v5 order: TData, TError, TVariables, TContext */
export type UseMutationOptions<
  TData = unknown,
  TError = Error,
  TVariables = void,
  TContext = unknown
> = {
  mutationFn: (variables: TVariables) => Promise<TData>;
  mutationKey?: readonly unknown[];
  onMutate?: (
    variables: TVariables
  ) => Promise<TContext | void> | TContext | void;
  onError?: (
    error: TError,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onSuccess?: (
    data: TData,
    variables: TVariables,
    context: TContext | undefined
  ) => void | Promise<void>;
  onSettled?: (
    data: TData | undefined,
    error: TError | null,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
};

type MutateCallbacks<TData, TError, TVariables, TContext> = {
  onSuccess?: (
    data: TData,
    variables: TVariables,
    context: TContext | undefined
  ) => void | Promise<void>;
  onError?: (
    error: TError,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onSettled?: (
    data: TData | undefined,
    error: TError | null,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
};

/**
 * @deprecated Prefer `useMutation` from react-query-compat (same implementation,
 *   TanStack-style name). Kept for a few call sites that use the old name.
 */
export function useAsyncMutation<
  TData,
  TError = Error,
  TVariables = void,
  TContext = unknown
>(config: UseMutationOptions<TData, TError, TVariables, TContext>): {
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
  status: MutationStatus;
  reset: () => void;
} {
  return useMutationImpl(config);
}

/** TanStack `useMutation` (v5 generic order). */
export function useMutation<
  TData,
  TError = Error,
  TVariables = void,
  TContext = unknown
>(config: UseMutationOptions<TData, TError, TVariables, TContext>): {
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
  status: MutationStatus;
  reset: () => void;
} {
  return useMutationImpl(config);
}

function useMutationImpl<
  TData,
  TError,
  TVariables,
  TContext
>(config: UseMutationOptions<TData, TError, TVariables, TContext>): {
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
  status: MutationStatus;
  reset: () => void;
} {
  const [status, setStatus] = useState<MutationStatus>('idle');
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
      let context: TContext | undefined;
      const onSuccess =
        callCallbacks?.onSuccess !== undefined
          ? async (
              d: TData,
              v: TVariables,
              ctx: TContext | undefined
            ) => {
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
        if (c.onMutate) {
          const ctx = await c.onMutate(variables);
          context = ctx as TContext | undefined;
        }
        const result = await c.mutationFn(variables);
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
