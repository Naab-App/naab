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

function buildMustIncludeParam(
  ids: Array<string | null | undefined>
): string {
  return Array.from(new Set(ids.filter((id): id is string => Boolean(id))))
    .sort()
    .join(',');
}

async function getPermissionsData(): Promise<MyPermissionsResponse | null> {
  const session = (await queryClient.ensureQueryData(
    api.auth.queryOptions.session()
  )) as Awaited<ReturnType<typeof api.auth.functions.getSession>>;
  const sessionData = session?.data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;
  const organizationId = sessionData?.activeOrganizationId ?? null;
  const userId = session?.data?.user?.id ?? null;

  if (!organizationId || !userId) {
    return null;
  }

  return queryClient.ensureQueryData(
    api.permissions.queryOptions.my({ organizationId, userId })
  );
}

export const Route = createFileRoute('/_app/reservations')({
  loaderDeps: ({ search }) => ({
    dentistId: search.dentistId ?? null
  }),
  loader: withRouteErrorHandling(async (args: unknown) => {
    const { deps } = args as { deps: { dentistId?: string | null } };
    const permissionsData = await getPermissionsData();
    const today = startOfDay(new Date());
    const start = new Date(today);
    start.setDate(start.getDate() - 7);
    const end = new Date(today);
    end.setDate(end.getDate() + 30);

    const visitsData = await queryClient.ensureQueryData(
      api.visits.queryOptions.list({
        start: start.toISOString(),
        end: end.toISOString()
      })
    );

    const dentistMustInclude = buildMustIncludeParam(
      [
        ...visitsData.data.map((visit) => visit.dentistId),
        deps.dentistId,
        permissionsData?.dentistId
      ]
    );
    const patientMustInclude = buildMustIncludeParam(
      visitsData.data.map((visit) => visit.patientId)
    );

    await Promise.all([
      prefetchIfAllowed(
        permissionsData,
        PERMISSIONS.DENTISTS_READ,
        api.dentists.queryOptions.list(
          dentistMustInclude ? { mustInclude: dentistMustInclude } : undefined
        )
      ),
      prefetchIfAllowed(
        permissionsData,
        PERMISSIONS.PATIENTS_READ,
        api.patients.queryOptions.list(
          patientMustInclude ? { mustInclude: patientMustInclude } : undefined
        )
      )
    ]);
  }),
  component: ReservationsPage,
  validateSearch: reservationsSearchSchema
});
