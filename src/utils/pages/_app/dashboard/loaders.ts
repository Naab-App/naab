import { api } from '@/api';
import { format } from 'date-fns';
import { PERMISSIONS } from '@/constants/core/permissions';
import { getCachedAppData, prefetchQueries } from '@/utils/core/route-guards';

export async function loader(): Promise<void> {
  const { permissionsData } = getCachedAppData();
  const myDentistId = permissionsData?.dentistId ?? null;
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  await prefetchQueries(permissionsData, [
    [PERMISSIONS.INVOICES_READ, api.dashboard.queryOptions.stats()],
    [PERMISSIONS.INVOICES_READ, api.dashboard.queryOptions.cashFlow('weekly')],
    [PERMISSIONS.INVOICES_READ, api.dashboard.queryOptions.salesStats()],
    [PERMISSIONS.PATIENTS_READ, api.dashboard.queryOptions.popularTreatments()],
    [PERMISSIONS.STOCK_READ, api.dashboard.queryOptions.stockOverview()],
    [PERMISSIONS.STOCK_READ, api.branches.queryOptions.list()],
    [
      PERMISSIONS.PATIENTS_READ,
      api.patients.queryOptions.list({
        page: 1,
        limit: 10,
        visitedByDentistId: myDentistId ?? undefined
      })
    ],
    [
      PERMISSIONS.MY_VISITS_READ,
      api.visits.queryOptions.list({
        date: todayStr,
        excludeFinished: true,
        upcomingOnly: true,
        dentistId: myDentistId ?? undefined
      })
    ]
  ]);
}
