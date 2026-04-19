import { api } from '@/api';
import { seedDashboardCaches } from '@/api/dashboard/cache-utils';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { format } from 'date-fns';
import {
  ensureQueryDataWithRevalidation,
  getCachedAppData,
  prefetchQueries,
  type PrefetchEntry
} from '@/utils/core/route-guards';

export async function loader(): Promise<void> {
  const { permissionsData } = getCachedAppData();
  const myDentistId = permissionsData?.dentistId ?? null;
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const dashboardPrefetchEntries: PrefetchEntry[] = [
    [null, api.dashboard.queryOptions.salesStats()],
    [null, api.dashboard.queryOptions.stockOverview()],
    [null, api.branches.queryOptions.list()],
    [null, api.patients.queryOptions.list()],
    [
      null,
      api.visits.queryOptions.list({
        date: todayStr,
        excludeFinished: true,
        upcomingOnly: true,
        dentistId: myDentistId ?? undefined
      })
    ]
  ];

  if (myDentistId) {
    dashboardPrefetchEntries.push([
      null,
      api.dashboard.queryOptions.dentistPatientCount(myDentistId)
    ]);
  }

  const [initData] = await Promise.all([
    ensureQueryDataWithRevalidation(api.dashboard.queryOptions.init()).catch(
      () => null
    ),
    prefetchQueries(dashboardPrefetchEntries)
  ]);

  if (initData) {
    seedDashboardCaches(queryClient, initData);
  }
}
