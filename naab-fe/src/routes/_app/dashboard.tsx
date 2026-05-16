import { createFileRoute } from '@tanstack/react-router';
import { DashboardPage } from '@/pages/_app/dashboard';
import { createStaticRouteDataLoader } from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/dashboard')({
  component: DashboardPage,
  loader: createStaticRouteDataLoader('/dashboard')
});
