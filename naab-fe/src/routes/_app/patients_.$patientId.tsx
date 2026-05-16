import { patientDetailSearchSchema } from '@/schemas/routes/_app/patient-detail';
import { createFileRoute } from '@tanstack/react-router';
import { PatientDetailPage } from '@/pages/_app/patient-detail';
import { assertConvexIdParam } from '@/utils/core/convex-route-params';
import { loadPatientDetailRouteData } from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/patients_/$patientId')({
  component: PatientDetailPage,
  validateSearch: patientDetailSearchSchema,
  beforeLoad: ({ params }) => {
    assertConvexIdParam(params, 'patientId');
  },
  loader: ({ params }) => {
    return loadPatientDetailRouteData(params.patientId);
  }
});
