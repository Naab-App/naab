import { queryClient } from '@/lib/convex/client';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics/types';
import { prefetchWarmupQuerySpecs } from '@/lib/convex/data/warmup/prefetch-query-specs';
import { buildAppTableWarmupQuerySpecs } from '@/lib/convex/data/warmup/table-page-warmup-specs';

function getActiveClinicIdFromCache(): string | null {
  const activeClinic = queryClient.getQueryData<ActiveClinicResponse | null>(
    clinicQueries.active(undefined, true).queryKey
  );

  return activeClinic?.id ?? null;
}

/**
 * Client-side route cache warmup. Uses the same Convex queries as table pages
 * (via fetchQuery) because bundled server warmup (ctx.runQuery) fails on
 * self-hosted Convex deployments.
 */
export async function prefetchDirectWarmupQueries(): Promise<number> {
  const activeClinicId = getActiveClinicIdFromCache();
  if (!activeClinicId) {
    return 0;
  }

  const specs = buildAppTableWarmupQuerySpecs(activeClinicId);

  return prefetchWarmupQuerySpecs(specs, queryClient);
}
