import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { DashboardPage } from '@/pages/_app/dashboard';

const dashboardSearchSchema = z.object({
  subscription: z.enum(['cancelled', 'success']).optional()
});

export type DashboardSearch = z.infer<typeof dashboardSearchSchema>;

export const Route = createFileRoute('/_app/dashboard')({
  component: DashboardPage,
  validateSearch: dashboardSearchSchema
});
