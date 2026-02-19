import { patientDetailSearchSchema } from '@/schemas/routes/_app/patient-detail';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/patient-detail';

export const Route = createFileRoute('/_app/patients_/$patientId')({
  loaderDeps: ({ search }) => ({
    isTeethDiagramTab: search.tab === 'teeth-diagram',
    isInvoicesTab: search.tab === 'invoices',
    isVisitHistoryTab: search.tab === 'visit-history',
    isPrescriptionsTab: search.tab === 'prescriptions'
  }),
  loader: (ctx) => loader(ctx),
  component: lazyRouteComponent(
    () => import('@/pages/_app/patient-detail'),
    'PatientDetailPage'
  ),
  validateSearch: patientDetailSearchSchema
});
