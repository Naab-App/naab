import { salesSearchSchema } from '@/schemas/routes/_app/sales';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/sales';

export const Route = createFileRoute('/_app/sales')({
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/sales'),
    'SalesPage'
  ),
  validateSearch: salesSearchSchema
});
