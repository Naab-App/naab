import { queries as familyQueries } from '@/lib/convex/data/families/queries';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { assertConvexIdParam } from '@/utils/core/convex-route-params';

export const Route = createFileRoute('/_app/families_/$familyId')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(
      familyQueries.detail(params.familyId, true)
    ),
  component: lazyRouteComponent(
    () => import('@/pages/_app/family-detail'),
    'FamilyDetailPage'
  ),
  beforeLoad: ({ params }) => {
    assertConvexIdParam(params, 'familyId');
  }
});
