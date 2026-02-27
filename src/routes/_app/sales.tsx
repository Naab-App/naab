import { salesSearchSchema } from '@/schemas/routes/_app/sales';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/sales';

export const Route = createFileRoute('/_app/sales')({
  staleTime: 1000 * 60 * 5,
  preloadStaleTime: 1000 * 60 * 5,
  loaderDeps: () => ({}),
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/sales'),
    'SalesPage'
  ),
  validateSearch: salesSearchSchema
});
