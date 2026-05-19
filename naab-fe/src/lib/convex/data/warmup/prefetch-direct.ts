import { queryClient } from '@/lib/convex/client';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics/types';
import { buildAppTableWarmupQuerySpecs } from '@/lib/convex/data/warmup/table-page-warmup-specs';

async function prefetchQueryOption(
  options: ReturnType<typeof buildAppTableWarmupQuerySpecs>[number]
): Promise<boolean> {
  try {
    await queryClient.fetchQuery({
      queryKey: options.queryKey,
      queryFn: options.queryFn,
      staleTime: Infinity
    } as Parameters<typeof queryClient.fetchQuery>[0]);

    return true;
  } catch {
    return false;
  }
}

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
  const results = await Promise.all(
    specs.map((options) => prefetchQueryOption(options))
  );

  return results.filter(Boolean).length;
}
