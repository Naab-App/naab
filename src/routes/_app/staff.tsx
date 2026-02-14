import { staffSearchSchema } from '@/schemas/routes/_app/staff';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/staff';

export const Route = createFileRoute('/_app/staff')({
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/staff'),
    'StaffPage'
  ),
  validateSearch: staffSearchSchema
});
