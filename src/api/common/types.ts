export interface MutationCallbacks<TData, TVariables, TContext = unknown> {
  onMutate?: (
    variables: TVariables,
    mutationContext?: unknown
  ) => Promise<TContext | undefined> | TContext | undefined;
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

export type IdBodyMutationVariables<
  TIdKey extends string,
  TBody,
  TExtra extends object = object
> = Record<TIdKey, string> & { body: TBody } & TExtra;
