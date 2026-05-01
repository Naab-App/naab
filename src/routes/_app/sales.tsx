import { STALE_TIME } from '@/api/common/constants';
import { salesSearchSchema } from '@/schemas/routes/_app/sales';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/sales')({
  staleTime: STALE_TIME.DEFAULT,
  component: lazyRouteComponent(
    () => import('@/pages/_app/sales'),
    'SalesPage'
  ),
  validateSearch: salesSearchSchema
});
