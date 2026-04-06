import { api } from '@/api';
import { seedDashboardCaches } from '@/api/dashboard/cache-utils';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { format } from 'date-fns';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { Permission } from '@/constants/core/permissions';
import {
  ensureQueryDataWithRevalidation,
  getCachedAppData,
  prefetchQueries
} from '@/utils/core/route-guards';

export async function loader(): Promise<void> {
  const { permissionsData } = getCachedAppData();
  const myDentistId = permissionsData?.dentistId ?? null;
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const dashboardPrefetchEntries: Array<[Permission | null, unknown]> = [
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
    prefetchQueries(permissionsData, dashboardPrefetchEntries)
  ]);

  if (initData) {
    seedDashboardCaches(queryClient, initData);
  }
}
