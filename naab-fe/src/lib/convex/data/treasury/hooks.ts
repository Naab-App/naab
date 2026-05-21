import { queries as treasuryQueries } from '@/lib/convex/data/treasury/queries';
import type {
  GetTreasurySummaryQueryParams,
  TreasuryQueryOptions
} from '@/lib/convex/data/treasury/types';
import { useQuery } from '@tanstack/react-query';

const hooks = {
  useGetTreasurySummary: (
    params?: GetTreasurySummaryQueryParams,
    options?: TreasuryQueryOptions
  ) => {
    const query = useQuery({
      ...treasuryQueries.summary(params, options?.enabled),
      ...(options?.errorDisplay
        ? { meta: { errorDisplay: options.errorDisplay } }
        : {})
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  }
};

export const treasury = hooks;
