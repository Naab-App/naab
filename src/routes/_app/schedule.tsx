import { createFileRoute } from '@tanstack/react-router';
import { startOfDay } from 'date-fns';

import { api } from '@/api';
import type { MyPermissionsResponse } from '@/api/permissions';
import { PERMISSIONS } from '@/constants/core/permissions';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { SchedulePage } from '@/pages/_app/schedule';
import { withRouteErrorHandling } from '@/utils/common';
import { prefetchIfAllowed } from '@/utils/core';

export const Route = createFileRoute('/_app/schedule')({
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

    const today = startOfDay(new Date());
    const start = new Date(today);
    start.setDate(start.getDate() - 7);
    const end = new Date(today);
    end.setDate(end.getDate() + 30);

    await Promise.all([
      queryClient.ensureQueryData(
        api.visits.queryOptions.byDateRange({
          start: start.toISOString(),
          end: end.toISOString()
        })
      ),
      prefetchIfAllowed(
        permissionsData,
        PERMISSIONS.BRANCHES_READ,
        api.branches.queryOptions.list({ isActive: true })
      )
    ]);
  }),
  component: SchedulePage
});
