import { createFileRoute } from '@tanstack/react-router';

import { api } from '@/api';
import { seedDashboardCaches } from '@/api/dashboard/cache-utils';
import type { MyPermissionsResponse } from '@/api/permissions';
import { PERMISSIONS } from '@/constants/core/permissions';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { DashboardPage } from '@/pages/_app/dashboard';
import { dashboardSearchSchema } from '@/schemas/routes/_app/dashboard';
import { withRouteErrorHandling } from '@/utils/common';
import { prefetchIfAllowed } from '@/utils/core';

export const Route = createFileRoute('/_app/dashboard')({
  validateSearch: dashboardSearchSchema,
  loader: withRouteErrorHandling(async () => {
    const session = await queryClient.ensureQueryData(
      api.auth.queryOptions.session()
    );
    const sessionPayload = session as
      | Awaited<ReturnType<typeof api.auth.functions.getSession>>
      | undefined;
    const sessionData = sessionPayload?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined;
    const organizationId = sessionData?.activeOrganizationId ?? null;
    const userId = sessionPayload?.data?.user?.id ?? null;

    const permissionsData =
      organizationId && userId
        ? ((await queryClient.ensureQueryData(
            api.permissions.queryOptions.my({
              organizationId,
              userId
            })
          )) as MyPermissionsResponse)
        : null;

    const myDentistId = permissionsData?.dentistId ?? null;

    const initData = await queryClient.ensureQueryData(
      api.dashboard.queryOptions.init()
    );
    seedDashboardCaches(queryClient, initData);

    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);

    await Promise.all([
      queryClient.ensureQueryData(api.dashboard.queryOptions.stockOverview()),
      queryClient.ensureQueryData(api.branches.queryOptions.list()),
      prefetchIfAllowed(
        permissionsData,
        PERMISSIONS.PATIENTS_READ,
        api.patients.queryOptions.list({ page: 1, limit: 10 })
      ),
      prefetchIfAllowed(
        permissionsData,
        PERMISSIONS.VISITS_READ,
        api.visits.queryOptions.byDate({
          date: todayStr,
          excludeFinished: true,
          upcomingOnly: true,
          dentistId: myDentistId ?? undefined
        })
      )
    ]);
  }),
  component: DashboardPage
});
