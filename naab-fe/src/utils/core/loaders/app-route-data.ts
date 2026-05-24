import { queryClient as defaultQueryClient } from '@/lib/convex/client';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics/types';
import { prefetchDirectWarmupQueries } from '@/lib/convex/data/warmup/prefetch-direct';
import type { QueryClient } from '@tanstack/react-query';
import { isBrowserOffline } from '@/utils/common/network-status';

const activeClinicQuery = clinicQueries.active(undefined, true);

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

function readCachedActiveClinicId(queryClient: QueryClient): string | null {
  const cached = queryClient.getQueryData<ActiveClinicResponse | null>(
    activeClinicQuery.queryKey
  );

  return cached?.id ?? null;
}

async function fetchActiveClinicId(
  queryClient: QueryClient
): Promise<string | null> {
  if (!isBrowserOffline()) {
    try {
      const activeClinic = await queryClient.fetchQuery({
        ...activeClinicQuery
      });

      return activeClinic?.id ?? null;
    } catch (error) {
      warnAppRouteData('active clinic fetch failed', error);
    }
  }

  return readCachedActiveClinicId(queryClient);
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
