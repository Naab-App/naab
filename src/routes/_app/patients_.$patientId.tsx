import { isLikelyConvexDocumentId } from '@/lib/convex/convex-ids';
import { patientDetailSearchSchema } from '@/schemas/routes/_app/patient-detail';
import {
  createFileRoute,
  lazyRouteComponent,
  notFound
} from '@tanstack/react-router';

export const Route = createFileRoute('/_app/patients_/$patientId')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/patient-detail'),
    'PatientDetailPage'
  ),
  validateSearch: patientDetailSearchSchema,
  beforeLoad: ({ params }) => {
    if (!isLikelyConvexDocumentId(params.patientId)) {
      throw notFound();
    }
  }
});
