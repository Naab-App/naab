import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { patientDetailSearchSchema } from '@/schemas/routes/_app/patient-detail';
import { createFileRoute } from '@tanstack/react-router';

import { PatientDetailPage } from '@/pages/_app/patient-detail';
import { handleResourceNotFound } from '@/utils/common';

export const Route = createFileRoute('/_app/patients_/$patientId')({
  loader: async ({ params }) => {
    const patientId = params.patientId;
    const patientData = await handleResourceNotFound(
      () => queryClient.ensureQueryData(api.patients.queryOptions.detail(patientId)),
      'patient'
    );
    return { patientData };
  },
  component: PatientDetailPage,
  validateSearch: patientDetailSearchSchema
});
