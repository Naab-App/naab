import { createFileRoute } from '@tanstack/react-router';

import { patientsListQueryOptions } from '@/api/patients';
import { DashboardPage } from '@/pages/_app/dashboard';
import { dashboardSearchSchema } from '@/schemas/routes/_app/dashboard';

export const Route = createFileRoute('/_app/dashboard')({
  beforeLoad: async (options) => {
    const { context } = options;
    await context.queryClient.ensureQueryData(patientsListQueryOptions());
  },
  component: DashboardPage,
  validateSearch: dashboardSearchSchema
});
