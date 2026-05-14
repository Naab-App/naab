import { createFileRoute } from '@tanstack/react-router';
import { FamilyDetailPage } from '@/pages/_app/family-detail';
import { assertConvexIdParam } from '@/utils/core/convex-route-params';

export const Route = createFileRoute('/_app/families_/$familyId')({
  component: FamilyDetailPage,
  beforeLoad: ({ params }) => {
    assertConvexIdParam(params, 'familyId');
  }
});
