import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import { patientDetailSearchSchema } from '@/schemas/routes/_app/patient-detail';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { assertConvexIdParam } from '@/utils/core/convex-route-params';

export const Route = createFileRoute('/_app/patients_/$patientId')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(
      patientQueries.detail(params.patientId, true)
    ),
  component: lazyRouteComponent(
    () => import('@/pages/_app/patient-detail'),
    'PatientDetailPage'
  ),
  validateSearch: patientDetailSearchSchema,
  beforeLoad: ({ params }) => {
    assertConvexIdParam(params, 'patientId');
  }
});
