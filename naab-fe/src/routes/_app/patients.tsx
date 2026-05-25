import { patientsSearchSchema } from '@/schemas/routes/_app/patients';
import { createFileRoute } from '@tanstack/react-router';
import { PatientsPage } from '@/pages/_app/patients';

// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';

export const Route = createFileRoute('/_app/patients')({
  // loader: createAppTableRouteLoader('/patients'),
  component: PatientsPage,
  validateSearch: patientsSearchSchema
});
