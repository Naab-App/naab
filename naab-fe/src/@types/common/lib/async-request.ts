export type AsyncRequestStatus = 'idle' | 'pending' | 'error' | 'success';


export interface UseAsyncRequestOptions<
  TData = unknown,
  TError = Error,
  TVariables = void,
  TContext = unknown
> {
  request: (variables: TVariables) => Promise<TData>;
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

export type AsyncRequestListenerOptions<
  TData,
  TError = Error,
  TVariables = void,
  TContext = unknown
> = Partial<
  Pick<
    UseAsyncRequestOptions<TData, TError, TVariables, TContext>,
    'onSuccess' | 'onError' | 'onSettled'
  >
>;


