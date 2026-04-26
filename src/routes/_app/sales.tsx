import { preloadSalesRoute } from '@/lib/routing/app-route-preloaders';
import { salesSearchSchema } from '@/schemas/routes/_app/sales';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/sales')({
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => preloadSalesRoute(context.queryClient, deps),
  staleTime: 1000 * 60 * 5,
  component: lazyRouteComponent(
    () => import('@/pages/_app/sales'),
    'SalesPage'
  ),
  validateSearch: salesSearchSchema
});
