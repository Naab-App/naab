import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/staff-detail';

export const Route = createFileRoute('/_app/staff_/$memberId')({
  loader: (ctx) => loader(ctx),
  component: lazyRouteComponent(
    () => import('@/pages/_app/staff-detail'),
    'StaffDetailPage'
  )
});
