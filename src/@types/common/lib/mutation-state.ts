export type MutationStatus = 'idle' | 'pending' | 'error' | 'success';

export interface UseMutationOptions<
  TData = unknown,
  TError = Error,
  TVariables = void,
  TContext = unknown
> {
  mutationFn: (variables: TVariables) => Promise<TData>;
  mutationKey?: readonly unknown[];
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
}

export interface MutateCallbacks<TData, TError, TVariables, TContext> {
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
}

export type MutationListenerOptions<
  TData,
  TError = Error,
  TVariables = void,
  TContext = unknown
> = Partial<
  Pick<
    UseMutationOptions<TData, TError, TVariables, TContext>,
    'onSuccess' | 'onError' | 'onSettled'
  >
>;
