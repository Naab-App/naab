import { familyDetailSearchSchema } from '@/schemas/routes/_app/family-detail';
import { createFileRoute } from '@tanstack/react-router';
import { FamilyDetailPage } from '@/pages/_app/family-detail';
import { assertConvexIdParam } from '@/utils/core/convex-route-params';
import { loadFamilyDetailRouteData } from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/families_/$familyId')({
  component: FamilyDetailPage,
  validateSearch: familyDetailSearchSchema,
  beforeLoad: ({ params }) => {
    assertConvexIdParam(params, 'familyId');
  },
  loader: ({ params }) => {
    return loadFamilyDetailRouteData(params.familyId);
  }
});
