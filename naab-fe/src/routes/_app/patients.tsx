import { patientsSearchSchema } from '@/schemas/routes/_app/patients';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/patients')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/patients'),
    'PatientsPage'
  ),
  validateSearch: patientsSearchSchema
});
