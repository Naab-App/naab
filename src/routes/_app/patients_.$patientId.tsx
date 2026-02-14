import { patientDetailSearchSchema } from '@/schemas/routes/_app/patient-detail';
import { createFileRoute } from '@tanstack/react-router';
import { PatientDetailPage } from '@/pages/_app/patient-detail';
import { loader } from '@/utils/pages/_app/patient-detail';

export const Route = createFileRoute('/_app/patients_/$patientId')({
  loaderDeps: ({ search }) => ({
    isTeethDiagramTab: search.tab === 'teeth-diagram',
    isInvoicesTab: search.tab === 'invoices',
    isVisitHistoryTab: search.tab === 'visit-history'
  }),
  loader: (ctx) => loader(ctx),
  component: PatientDetailPage,
  validateSearch: patientDetailSearchSchema
});
