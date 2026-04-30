import { staffSearchSchema } from '@/schemas/routes/_app/staff';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/staff')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/staff'),
    'StaffPage'
  ),
  validateSearch: staffSearchSchema
});
