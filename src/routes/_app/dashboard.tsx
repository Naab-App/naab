import { api } from '@/api';
import type { MyPermissionsResponse } from '@/api/permissions';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { dashboardSearchSchema } from '@/schemas/routes/_app/dashboard';
import { createFileRoute } from '@tanstack/react-router';

import { PERMISSIONS } from '@/constants/core/permissions';
import { DashboardPage } from '@/pages/_app/dashboard';
import { withRouteErrorHandling } from '@/utils/common';
import { prefetchIfAllowed } from '@/utils/core';

function prefetchDashboardDataInBackground(
  permissionsData: MyPermissionsResponse | null
) {
  const myDentistId = permissionsData?.dentistId ?? null;

  void Promise.all([
    prefetchIfAllowed(
      permissionsData,
      PERMISSIONS.INVOICES_READ,
      api.dashboard.queryOptions.stats()
    ),
    prefetchIfAllowed(
      permissionsData,
      PERMISSIONS.PATIENTS_READ,
      api.dashboard.queryOptions.popularTreatments()
    ),
    prefetchIfAllowed(
      permissionsData,
      PERMISSIONS.INVOICES_READ,
      api.dashboard.queryOptions.cashFlow('weekly')
    ),
    prefetchIfAllowed(
      permissionsData,
      PERMISSIONS.PATIENTS_READ,
      api.patients.queryOptions.list({ page: 1, limit: 10 })
    ),
    prefetchIfAllowed(
      permissionsData,
      PERMISSIONS.STOCK_READ,
      api.dashboard.queryOptions.stockOverview()
    ),
    myDentistId
      ? prefetchIfAllowed(
          permissionsData,
          PERMISSIONS.APPOINTMENTS_READ,
          api.appointments.queryOptions.byDate(new Date(), {
            excludeFinished: true,
            dentistId: myDentistId
          })
        )
      : Promise.resolve(undefined)
  ])
    .catch(() => undefined);
}

export const Route = createFileRoute('/_app/dashboard')({
  validateSearch: dashboardSearchSchema,
  loader: withRouteErrorHandling(async () => {
    const session = queryClient.getQueryData(api.auth.keys.getSession) as
      | Awaited<ReturnType<typeof api.auth.functions.getSession>>
      | undefined;
    const sessionData = session?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined;
    const organizationId = sessionData?.activeOrganizationId ?? null;
    const userId = session?.data?.user?.id ?? null;

    const permissionsData = queryClient.getQueryData(
      api.permissions.keys.my({ organizationId, userId })
    ) as MyPermissionsResponse | null;

    prefetchDashboardDataInBackground(permissionsData);
  }),
  component: DashboardPage
});
