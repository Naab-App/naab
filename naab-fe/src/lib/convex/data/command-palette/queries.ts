import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

const commandPaletteUnifiedEntitySearchIds = {
  clinicId: 'clinics'
} as const;

export const queries = {
  unifiedEntitySearch: makeConvexQuery(
    convexApi.commandPalette.unifiedEntitySearch,
    {
      ids: commandPaletteUnifiedEntitySearchIds
    }
  )
};

export const toCommandPaletteUnifiedEntitySearchRequestArgs =
  queries.unifiedEntitySearch.args;
