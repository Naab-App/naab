import { patientDetailQueryOptions } from '@/api/patients';
import { patientDetailSearchSchema } from '@/schemas/routes/_app/patient-detail';
import { createFileRoute } from '@tanstack/react-router';

import { PatientDetailPage } from '@/pages/_app/patient-detail';
import { handleResourceNotFound } from '@/utils/common';

export const Route = createFileRoute('/_app/patients_/$patientId')({
  loader: async ({ context, params }) => {
    const patientId = params.patientId;
    const patientData = await handleResourceNotFound(
      () =>
        context.queryClient.ensureQueryData(
          patientDetailQueryOptions(patientId)
        ),
      'patient'
    );
    return { patientData };
  },
  component: PatientDetailPage,
  validateSearch: patientDetailSearchSchema
});
