import { createFileRoute } from '@tanstack/react-router';

import { appointmentsListQueryOptions } from '@/api/appointments';
import { patientDetailQueryOptions } from '@/api/patients';
import { treatmentPlansListQueryOptions } from '@/api/treatment-plans';
import { PatientDetailPage } from '@/pages/_app/patient-detail';
import { patientDetailSearchSchema } from '@/schemas/routes/_app/patient-detail';
import { handleResourceNotFound } from '@/utils/common';

export const Route = createFileRoute('/_app/patients_/$patientId')({
  loader: async ({ context, params }) => {
    const patientId = params.patientId;

    // Prefetch tab data in parallel with patient data for instant tab switching
    const [patientData] = await Promise.all([
      handleResourceNotFound(
        () => context.queryClient.ensureQueryData(patientDetailQueryOptions(patientId)),
        'patient'
      ),
      // Prefetch treatment plans tab data
      context.queryClient.prefetchQuery(treatmentPlansListQueryOptions({ patientId })),
      // Prefetch appointment history tab data
      context.queryClient.prefetchQuery(appointmentsListQueryOptions({ patientId, limit: 100 }))
    ]);

    return { patientData };
  },
  component: PatientDetailPage,
  validateSearch: patientDetailSearchSchema
});
