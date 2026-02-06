import { createFileRoute } from '@tanstack/react-router';

import { api } from '@/api';
import type { MyPermissionsResponse } from '@/api/permissions';
import { PERMISSIONS } from '@/constants/core/permissions';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { StaffPage } from '@/pages/_app/staff';
import { staffSearchSchema } from '@/schemas/routes/_app/staff';
import { withRouteErrorHandling } from '@/utils/common';
import { prefetchIfAllowed } from '@/utils/core';

export const Route = createFileRoute('/_app/staff')({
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

    await Promise.all([
      prefetchIfAllowed(
        permissionsData,
        PERMISSIONS.DENTISTS_READ,
        api.dentists.queryOptions.list()
      ),
      queryClient.ensureQueryData(
        api.clinics.queryOptions.staffList({ page: 1, limit: 10 })
      ),
      queryClient.ensureQueryData(api.dashboard.queryOptions.salesStats())
    ]);
  }),
  component: StaffPage,
  validateSearch: staffSearchSchema
});
