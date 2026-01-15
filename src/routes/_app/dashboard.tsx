import { appointmentsByDateQueryOptions } from '@/api/appointments/query-options';
import {
  dashboardStatsQueryOptions,
  visitorStatsQueryOptions
} from '@/api/dashboard/query-options';
import { dashboardSearchSchema } from '@/schemas/routes/_app/dashboard';
import { createFileRoute } from '@tanstack/react-router';

import { DashboardPage } from '@/pages/_app/dashboard';

export const Route = createFileRoute('/_app/dashboard')({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.prefetchQuery(dashboardStatsQueryOptions()),
      context.queryClient.prefetchQuery(visitorStatsQueryOptions()),
      context.queryClient.prefetchQuery(
        appointmentsByDateQueryOptions(new Date())
      )
    ]);
  },
  component: DashboardPage,
  validateSearch: dashboardSearchSchema
});
