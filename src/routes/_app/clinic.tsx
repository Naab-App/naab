import { clinicSearchSchema } from '@/schemas/routes/_app/clinic';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/clinic')({
  validateSearch: clinicSearchSchema,
  component: lazyRouteComponent(
    () => import('@/pages/_app/clinic'),
    'ClinicPage'
  )
});
