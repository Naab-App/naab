import { createFileRoute } from '@tanstack/react-router';
import { queryClient } from '@/lib/convex/client';
import { DashboardPage } from '@/pages/_app/dashboard';
import { loadDashboardRouteData } from '@/utils/core/loaders/dashboard-route-data';

export const Route = createFileRoute('/_app/dashboard')({
  loader: () => loadDashboardRouteData(queryClient),
  component: DashboardPage
});
