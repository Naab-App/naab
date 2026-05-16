import { createFileRoute } from '@tanstack/react-router';
import { StaffDetailPage } from '@/pages/_app/staff-detail';
import { assertConvexIdParam } from '@/utils/core/convex-route-params';
import { ensureStaffDetailRouteData } from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/staff_/$memberId')({
  component: StaffDetailPage,
  beforeLoad: ({ params }) => {
    assertConvexIdParam(params, 'memberId');
  },
  loader: ({ params }) => {
    return ensureStaffDetailRouteData(params.memberId);
  }
});
