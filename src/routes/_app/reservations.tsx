import { createFileRoute } from '@tanstack/react-router';

import { appointmentsByDateQueryOptions } from '@/api/appointments';
import { authKeys, getSessionFn } from '@/api/auth';
import { dentistsListQueryOptions } from '@/api/dentists';
import { patientsListQueryOptions } from '@/api/patients';
import type { MyPermissionsResponse } from '@/api/permissions';
import { permissionsKeys } from '@/api/permissions';
import { PERMISSIONS } from '@/constants/core/route-permissions';
import { prefetchIfAllowed } from '@/lib/route-guards';
import { ReservationsPage } from '@/pages/_app/reservations';
import { reservationsSearchSchema } from '@/schemas/routes/_app/reservations';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/reservations')({
  loader: withRouteErrorHandling(async ({ context }) => {
    const session = context.queryClient.getQueryData(authKeys.getSession) as
      | Awaited<ReturnType<typeof getSessionFn>>
      | undefined;
    const sessionData = session?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined;
    const organizationId = sessionData?.activeOrganizationId ?? null;
    const userId = session?.data?.user?.id ?? null;

    const permissionsData = context.queryClient.getQueryData(
      permissionsKeys.my({ organizationId, userId })
    ) as MyPermissionsResponse | null;

    await Promise.all([
      context.queryClient.ensureQueryData(dentistsListQueryOptions()),
      context.queryClient.ensureQueryData(appointmentsByDateQueryOptions(new Date())),
      prefetchIfAllowed(
        context.queryClient,
        permissionsData,
        PERMISSIONS.PATIENTS_READ,
        patientsListQueryOptions()
      )
    ]);
  }),
  component: ReservationsPage,
  validateSearch: reservationsSearchSchema
});
