import type { UnbrandConvexIds } from '@/lib/convex/unbrand-convex-ids';

/**
 * Asserts a payload built from plain strings matches Convex `FunctionArgs` for imperative `query` / `mutation`.
 * Prefer building args with `Id<>` from `@/lib/convex/convex-ids` at the edge so you need fewer of these.
 */
export function castConvexArgs<A>(args: UnbrandConvexIds<A>): A {
  return args as A;
}
