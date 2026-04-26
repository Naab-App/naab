import { queries as salesStatsQueries } from '@/lib/convex/data/sales-stats/queries';
import type {
  GetSalesStatsQueryParams,
  SalesStatsQueryOptions
} from '@/lib/convex/data/sales-stats/types';
import { useQuery } from '@tanstack/react-query';

export const hooks = {
  useGetSalesStats: (
    params: GetSalesStatsQueryParams,
    options?: SalesStatsQueryOptions
  ) => {
    const query = useQuery({
      ...salesStatsQueries.stats(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  }
};

export const salesStats = hooks;
