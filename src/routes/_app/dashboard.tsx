import { createFileRoute } from '@tanstack/react-router';

import { appointmentsByDateQueryOptions } from '@/api/appointments';
import { authKeys, getSessionFn } from '@/api/auth';
import {
  cashFlowQueryOptions,
  dashboardStatsQueryOptions,
  popularTreatmentsQueryOptions
} from '@/api/dashboard';
import { dentistsListQueryOptions } from '@/api/dentists';
import { patientsListQueryOptions } from '@/api/patients';
import type { MyPermissionsResponse } from '@/api/permissions';
import { permissionsKeys } from '@/api/permissions';
import { stockListQueryOptions } from '@/api/stock';
import { PERMISSIONS } from '@/constants/core/route-permissions';
import { prefetchIfAllowed } from '@/lib/route-guards';
import { DashboardPage } from '@/pages/_app/dashboard';
import { dashboardSearchSchema } from '@/schemas/routes/_app/dashboard';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/dashboard')({
  validateSearch: dashboardSearchSchema,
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

    const [dentistsData] = await Promise.all([
      context.queryClient.ensureQueryData(dentistsListQueryOptions()),
      prefetchIfAllowed(
        context.queryClient,
        permissionsData,
        PERMISSIONS.INVOICES_READ,
        dashboardStatsQueryOptions()
      ),
      context.queryClient.ensureQueryData(popularTreatmentsQueryOptions()),
      prefetchIfAllowed(
        context.queryClient,
        permissionsData,
        PERMISSIONS.INVOICES_READ,
        cashFlowQueryOptions('weekly')
      ),
      prefetchIfAllowed(
        context.queryClient,
        permissionsData,
        PERMISSIONS.PATIENTS_READ,
        patientsListQueryOptions()
      ),
      prefetchIfAllowed(
        context.queryClient,
        permissionsData,
        PERMISSIONS.STOCK_READ,
        stockListQueryOptions({ status: 'low_stock', limit: 5 })
      ),
      prefetchIfAllowed(
        context.queryClient,
        permissionsData,
        PERMISSIONS.STOCK_READ,
        stockListQueryOptions({ status: 'out_of_stock', limit: 5 })
      ),
      prefetchIfAllowed(
        context.queryClient,
        permissionsData,
        PERMISSIONS.STOCK_READ,
        stockListQueryOptions({ limit: 1 })
      )
    ]);

    const myDentist = dentistsData?.data?.find((d) => d.userId === userId);

    if (myDentist) {
      await prefetchIfAllowed(
        context.queryClient,
        permissionsData,
        PERMISSIONS.APPOINTMENTS_READ,
        appointmentsByDateQueryOptions(new Date(), {
          excludeFinished: true,
          dentistId: myDentist.id
        })
      );
    }
  }),
  component: DashboardPage
});
