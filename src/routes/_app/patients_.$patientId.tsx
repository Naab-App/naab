import { createFileRoute } from '@tanstack/react-router';

import { PatientDetailPage } from '@/pages/_app/patient-detail';

export const Route = createFileRoute('/_app/patients_/$patientId')({
  component: PatientDetailPage
});
