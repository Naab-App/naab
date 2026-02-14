import { reportsSearchSchema } from '@/schemas/routes/_app/reports';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/reports';

export const Route = createFileRoute('/_app/reports')({
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/reports'),
    'ReportsPage'
  ),
  validateSearch: reportsSearchSchema
});
