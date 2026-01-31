import { dashboardSearchSchema } from '@/schemas/routes/_app/dashboard';
import { createFileRoute } from '@tanstack/react-router';

import { DashboardPage } from '@/pages/_app/dashboard';

export const Route = createFileRoute('/_app/dashboard')({
  component: DashboardPage,
  validateSearch: dashboardSearchSchema
});
