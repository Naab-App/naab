export interface MutationCallbacks<TData, TVariables, TContext = unknown> {
  onMutate?: (
    variables: TVariables,
    mutationContext?: unknown
  ) => Promise<TContext> | TContext;
  onSuccess?: (
    data: TData,
    variables: TVariables,
    onMutateResult: TContext | undefined,
    mutationContext?: unknown
  ) => Promise<unknown> | unknown;
  onError?: (
    error: Error,
    variables: TVariables,
    onMutateResult: TContext | undefined,
    mutationContext?: unknown
  ) => Promise<unknown> | unknown;
  onSettled?: (
    data: TData | undefined,
    error: Error | null,
    variables: TVariables,
    onMutateResult: TContext | undefined,
    mutationContext?: unknown
  ) => Promise<unknown> | unknown;
}
