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
import { stockListQueryOptions } from '@/api/stock';
import { DashboardPage } from '@/pages/_app/dashboard';
import { dashboardSearchSchema } from '@/schemas/routes/_app/dashboard';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/dashboard')({
  validateSearch: dashboardSearchSchema,
  loader: withRouteErrorHandling(async ({ context }) => {
    const [dentistsData] = await Promise.all([
      context.queryClient.ensureQueryData(dentistsListQueryOptions()),
      context.queryClient.ensureQueryData(dashboardStatsQueryOptions()),
      context.queryClient.ensureQueryData(popularTreatmentsQueryOptions()),
      context.queryClient.ensureQueryData(cashFlowQueryOptions('weekly')),
      context.queryClient.ensureQueryData(patientsListQueryOptions()),
      context.queryClient.ensureQueryData(
        stockListQueryOptions({ status: 'low_stock', limit: 5 })
      ),
      context.queryClient.ensureQueryData(
        stockListQueryOptions({ status: 'out_of_stock', limit: 5 })
      ),
      context.queryClient.ensureQueryData(stockListQueryOptions({ limit: 1 }))
    ]);

    const session = context.queryClient.getQueryData(authKeys.getSession) as
      | Awaited<ReturnType<typeof getSessionFn>>
      | undefined;
    const userId = session?.data?.user?.id;
    const myDentist = dentistsData?.data?.find((d) => d.userId === userId);

    if (myDentist) {
      await context.queryClient.ensureQueryData(
        appointmentsByDateQueryOptions(new Date(), {
          excludeFinished: true,
          dentistId: myDentist.id
        })
      );
    }
  }),
  component: DashboardPage
});
