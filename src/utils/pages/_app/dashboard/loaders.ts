import { api } from '@/api';
import { seedDashboardCaches } from '@/api/dashboard/cache-utils';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { format } from 'date-fns';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  ensureQueryDataWithRevalidation,
  getCachedAppData,
  prefetchQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export async function loader() {
  const { permissionsData } = getCachedAppData();
  const myDentistId = permissionsData?.dentistId ?? null;
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const showInitialSkeleton = shouldShowInitialSkeletonForQueries(
    api.dashboard.queryOptions.salesStats(),
    api.patients.queryOptions.list()
  );

  const [initData] = await Promise.all([
    ensureQueryDataWithRevalidation(api.dashboard.queryOptions.init()).catch(
      () => null
    ),
    prefetchQueries(permissionsData, [
      [PERMISSIONS.INVOICES_READ, api.dashboard.queryOptions.salesStats()],
      [PERMISSIONS.STOCK_READ, api.dashboard.queryOptions.stockOverview()],
      [PERMISSIONS.STOCK_READ, api.branches.queryOptions.list()],
      [PERMISSIONS.PATIENTS_READ, api.patients.queryOptions.list()],
      [
        PERMISSIONS.MY_VISITS_READ,
        api.visits.queryOptions.list({
          date: todayStr,
          excludeFinished: true,
          upcomingOnly: true,
          dentistId: myDentistId ?? undefined
        })
      ]
    ])
  ]);

  if (initData) {
    seedDashboardCaches(queryClient, initData);
  }

  return { showInitialSkeleton };
}
