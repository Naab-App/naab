import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/staff_/$memberId')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/staff-detail'),
    'StaffDetailPage'
  )
});
