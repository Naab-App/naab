import { createFileRoute } from '@tanstack/react-router';

import { patientDetailQueryOptions } from '@/api/patients';
import { PatientDetailPage } from '@/pages/_app/patient-detail';

export const Route = createFileRoute('/_app/patients_/$patientId')({
  loader: async ({ context, params }) => {
    const patientData = await context.queryClient.ensureQueryData(
      patientDetailQueryOptions(params.patientId)
    );
    return { patientData };
  },
  component: PatientDetailPage
});
