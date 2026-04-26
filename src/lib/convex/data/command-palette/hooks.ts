import { queries as commandPaletteQueries } from '@/lib/convex/data/command-palette/queries';
import type {
  CommandPaletteQueryOptions,
  CommandPaletteUnifiedEntitySearchQueryParams
} from '@/lib/convex/data/command-palette/types';
import { useQuery } from '@tanstack/react-query';

export const hooks = {
  useGetUnifiedEntitySearch: (
    params?: CommandPaletteUnifiedEntitySearchQueryParams,
    options?: CommandPaletteQueryOptions
  ) => {
    const isEnabled =
      !!params &&
      (params.search.trim().length > 0 || !!params.buckets?.length) &&
      (options?.enabled ?? true);
    const query = useQuery({
      ...commandPaletteQueries.unifiedEntitySearch(params, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  }
};

export const commandPalette = hooks;
