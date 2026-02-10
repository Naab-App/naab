import { createFileRoute } from '@tanstack/react-router';
import { startOfDay } from 'date-fns';

import { api } from '@/api';
import type { MyPermissionsResponse } from '@/api/permissions';
import { PERMISSIONS } from '@/constants/core/permissions';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { ReservationsPage } from '@/pages/_app/reservations';
import { reservationsSearchSchema } from '@/schemas/routes/_app/reservations';
import { withRouteErrorHandling } from '@/utils/common';
import { prefetchIfAllowed } from '@/utils/core';

export const Route = createFileRoute('/_app/reservations')({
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

    const visitsData = await queryClient.ensureQueryData(
      api.visits.queryOptions.byDateRange({
        start: start.toISOString(),
        end: end.toISOString()
      })
    );

    const dentistIds = [...new Set(visitsData.data.map((v) => v.dentistId))];
    const patientIds = [...new Set(visitsData.data.map((v) => v.patientId))];

    await Promise.all([
      prefetchIfAllowed(
        permissionsData,
        PERMISSIONS.DENTISTS_READ,
        api.dentists.queryOptions.list(
          dentistIds.length ? { mustInclude: dentistIds.join(',') } : undefined
        )
      ),
      prefetchIfAllowed(
        permissionsData,
        PERMISSIONS.PATIENTS_READ,
        api.patients.queryOptions.list(
          patientIds.length ? { mustInclude: patientIds.join(',') } : undefined
        )
      )
    ]);
  }),
  component: ReservationsPage,
  validateSearch: reservationsSearchSchema
});
