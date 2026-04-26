import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type SalesStatsResponse = FunctionReturnType<
  typeof api.dashboard.getSalesStats
>;
export type SalesStatItem = SalesStatsResponse;

export type GetSalesStatsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.dashboard.getSalesStats>
>;

export interface SalesStatsQueryOptions {
  enabled?: boolean;
}
