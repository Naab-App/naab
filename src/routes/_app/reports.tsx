import { reportsSearchSchema } from '@/schemas/routes/_app/reports';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/reports')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/reports'),
    'ReportsPage'
  ),
  validateSearch: reportsSearchSchema
});
