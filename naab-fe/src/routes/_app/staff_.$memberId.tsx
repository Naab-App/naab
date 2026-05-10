import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { assertConvexIdParam } from '@/utils/core/convex-route-params';

export const Route = createFileRoute('/_app/staff_/$memberId')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/staff-detail'),
    'StaffDetailPage'
  ),
  beforeLoad: ({ params }) => {
    assertConvexIdParam(params, 'memberId');
  }
});
