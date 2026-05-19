import { createFileRoute } from '@tanstack/react-router';
import { StaffDetailPage } from '@/pages/_app/staff-detail';
import { assertConvexIdParam } from '@/utils/core/convex/convex-route-params';

export const Route = createFileRoute('/_app/staff_/$memberId')({
  component: StaffDetailPage,
  beforeLoad: ({ params }) => {
    assertConvexIdParam(params, 'memberId');
  }
});
