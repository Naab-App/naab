import { preloadReportsRoute } from '@/lib/routing/app-route-preloaders';
import { reportsSearchSchema } from '@/schemas/routes/_app/reports';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/reports')({
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => preloadReportsRoute(context.queryClient, deps),
  component: lazyRouteComponent(
    () => import('@/pages/_app/reports'),
    'ReportsPage'
  ),
  validateSearch: reportsSearchSchema
});
