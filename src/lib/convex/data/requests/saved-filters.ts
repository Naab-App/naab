import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';
import type {
  CreateSavedFilterRequest,
  GetSavedFiltersParams,
  SavedFilterResponse,
  UpdateSavedFilterRequest
} from '@/lib/convex/api';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured (VITE_CONVEX_URL).');
  }

  return convexClient;
}

async function getSavedFiltersFn(
  params: GetSavedFiltersParams
): Promise<SavedFilterResponse[]> {
  return await requireConvexClient().query(
    convexApi.savedFilters.list,
    castConvexArgs<FunctionArgs<typeof convexApi.savedFilters.list>>({
      feature: params.feature
    })
  );
}

async function createSavedFilterFn(
  body: CreateSavedFilterRequest
): Promise<SavedFilterResponse> {
  return await requireConvexClient().mutation(
    convexApi.savedFilters.create,
    castConvexArgs<FunctionArgs<typeof convexApi.savedFilters.create>>(body)
  );
}

async function updateSavedFilterFn(
  filterId: string,
  body: UpdateSavedFilterRequest
): Promise<SavedFilterResponse> {
  const args: {
    filterId: string;
    name?: string;
    filterData?: unknown;
  } = { filterId };
  if (body.name !== undefined) {
    args.name = body.name;
  }
  if (body.filterData !== undefined) {
    args.filterData = body.filterData;
  }

  return await requireConvexClient().mutation(
    convexApi.savedFilters.update,
    castConvexArgs<FunctionArgs<typeof convexApi.savedFilters.update>>(args)
  );
}

async function deleteSavedFilterFn(filterId: string) {
  await requireConvexClient().mutation(
    convexApi.savedFilters.remove,
    castConvexArgs<FunctionArgs<typeof convexApi.savedFilters.remove>>({
      filterId
    })
  );
}

export const functions = {
  getSavedFilters: getSavedFiltersFn,
  createSavedFilter: createSavedFilterFn,
  updateSavedFilter: updateSavedFilterFn,
  deleteSavedFilter: deleteSavedFilterFn
};

export {
  getSavedFiltersFn,
  createSavedFilterFn,
  updateSavedFilterFn,
  deleteSavedFilterFn
};
