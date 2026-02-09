import { api } from '@/api';
import { seedDashboardCaches } from '@/api/dashboard/cache-utils';
import type { MyPermissionsResponse } from '@/api/permissions';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { dashboardSearchSchema } from '@/schemas/routes/_app/dashboard';
import { createFileRoute } from '@tanstack/react-router';

import { PERMISSIONS } from '@/constants/core/permissions';
import { DashboardPage } from '@/pages/_app/dashboard';
import { withRouteErrorHandling } from '@/utils/common';
import { prefetchIfAllowed } from '@/utils/core';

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

    const myDentistId = permissionsData?.dentistId ?? null;

    const initData = await queryClient.ensureQueryData(
      api.dashboard.queryOptions.init()
    );
    seedDashboardCaches(queryClient, initData);

    const today = new Date();
    const todayStr = today.toISOString().split('T')[0]!;

    await Promise.all([
      queryClient.ensureQueryData(api.dashboard.queryOptions.stockOverview()),
      queryClient.ensureQueryData(api.branches.queryOptions.list()),
      prefetchIfAllowed(
        permissionsData,
        PERMISSIONS.PATIENTS_READ,
        api.patients.queryOptions.list({ page: 1, limit: 10 })
      ),
      myDentistId
        ? prefetchIfAllowed(
          permissionsData,
          PERMISSIONS.VISITS_READ,
          api.visits.queryOptions.byDate({
            date: todayStr,
            excludeFinished: true,
            dentistId: myDentistId
          })
        )
        : Promise.resolve(undefined)
    ]);
  }),
  component: DashboardPage
});
