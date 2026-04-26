import type { api } from '@/lib/convex/convex-server-api';
import type { FunctionReturnType } from 'convex/server';

/** Default list pagination meta shape from Convex `buildMeta` (via a canonical list query). */
type CanonicalList = FunctionReturnType<typeof api.patients.list>;
export type ConvexListMeta = CanonicalList['meta'];

/** Options for Convex `useQuery`-based data hooks. Subscriptions are live; there is no client cache. */
export interface ConvexQueryHookOptions {
  /** When `false`, the hook passes `'skip'` to `useQuery`. */
  enabled?: boolean;
  /**
   * When the query re-runs and `data` is temporarily `undefined`, keep showing the last
   * value until the subscription updates (stale-while-revalidate for UI).
   */
  staleWhileRevalidate?: boolean;
}

export interface PaginatedResponse<TData> {
  data: TData[];
  meta: ConvexListMeta;
}
