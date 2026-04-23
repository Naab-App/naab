import { isLikelyConvexDocumentId } from '@/lib/convex/convex-ids';
import {
  createFileRoute,
  lazyRouteComponent,
  notFound
} from '@tanstack/react-router';

export const Route = createFileRoute('/_app/staff_/$memberId')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/staff-detail'),
    'StaffDetailPage'
  ),
  beforeLoad: ({ params }) => {
    if (!isLikelyConvexDocumentId(params.memberId)) {
      throw notFound();
    }
  }
});
