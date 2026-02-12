import type { UseMutationOptions } from '@tanstack/react-query';

export type MutationCallbacks<
  TData,
  TVariables,
  TContext = void
> = Pick<
  UseMutationOptions<TData, Error, TVariables, TContext>,
  'onMutate' | 'onSuccess' | 'onError' | 'onSettled'
>;
