import { queryClient as defaultQueryClient } from '@/lib/convex/client';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics/types';
import { prefetchDirectWarmupQueries } from '@/lib/convex/data/warmup/prefetch-direct';
import type { QueryClient } from '@tanstack/react-query';
import { isBrowserOffline } from '@/utils/common/network-status';

function warnAppRouteData(message: string, error?: unknown): void {
  if (!import.meta.env.DEV) {
    return;
  }

  if (error !== undefined) {
    console.warn(`[app-route-data] ${message}`, error);

    return;
  }

  console.warn(`[app-route-data] ${message}`);
}

async function fetchActiveClinicId(
  queryClient: QueryClient
): Promise<string | null> {
  if (isBrowserOffline()) {
    const cached = queryClient.getQueryData<ActiveClinicResponse | null>(
      clinicQueries.active(undefined, true).queryKey
    );

    return cached?.id ?? null;
  }

  try {
    const activeClinic = await queryClient.fetchQuery({
      ...clinicQueries.active(undefined, true)
    });

    return activeClinic?.id ?? null;
  } catch (error) {
    warnAppRouteData('active clinic fetch failed', error);

    const cached = queryClient.getQueryData<ActiveClinicResponse | null>(
      clinicQueries.active(undefined, true).queryKey
    );

    return cached?.id ?? null;
  }
}

/**
 * Prefetch table-page queries for the target route before the page mounts.
 * Skips work when TanStack already has the same query keys (idle warmup or prior visit).
 */
export async function loadAppRouteData(
  pathname: string,
  queryClient: QueryClient = defaultQueryClient
): Promise<void> {
  if (typeof window === 'undefined') {
    return;
  }

  const activeClinicId = await fetchActiveClinicId(queryClient);
  if (!activeClinicId) {
    warnAppRouteData('skipped: active clinic not available');

    return;
  }

  await prefetchDirectWarmupQueries([pathname]);
}
