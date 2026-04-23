/**
 * `useQuery` / `useMutation` from `convex/react` with args widened so
 * `Id<"table">` fields accept plain `string` (e.g. from routes). Pass-through at runtime.
 */
import { useMemo } from 'react';
import {
  useMutation as baseUseMutation,
  useQuery as baseUseQuery
} from 'convex/react';
import type { FunctionArgs, FunctionReference, FunctionReturnType } from 'convex/server';

import type { UnbrandConvexIds } from '@/lib/convex/unbrand-convex-ids';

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

export interface ReactMutationLoose<Mutation extends FunctionReference<'mutation'>> {
  (args: UnbrandConvexIds<FunctionArgs<Mutation>>): Promise<
    FunctionReturnType<Mutation>
  >;
  withOptimisticUpdate(
    optimistic: import('convex/react').ReactMutation<Mutation>['withOptimisticUpdate'] extends (
      o: infer O
    ) => unknown
      ? O
      : never
  ): ReactMutationLoose<Mutation>;
}

function wrapMutation<M extends FunctionReference<'mutation'>>(
  m: import('convex/react').ReactMutation<M>
): ReactMutationLoose<M> {
  const wrapped = (args: UnbrandConvexIds<FunctionArgs<M>>) =>
    m(args as FunctionArgs<M>);
  Object.assign(wrapped, {
    withOptimisticUpdate: (
      optimistic: Parameters<
        import('convex/react').ReactMutation<M>['withOptimisticUpdate']
      >[0]
    ) => wrapMutation(m.withOptimisticUpdate(optimistic))
  });
  return wrapped as ReactMutationLoose<M>;
}

export function useMutation<M extends FunctionReference<'mutation'>>(
  mutation: M
): ReactMutationLoose<M> {
  const m = baseUseMutation(mutation);
  return useMemo(() => wrapMutation(m), [m]);
}
