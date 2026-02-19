import { patientsSearchSchema } from '@/schemas/routes/_app/patients';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/patients';

export const Route = createFileRoute('/_app/patients')({
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/patients'),
    'PatientsPage'
  ),
  validateSearch: patientsSearchSchema
});
