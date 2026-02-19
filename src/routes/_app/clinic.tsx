import { clinicSearchSchema } from '@/schemas/routes/_app/clinic';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/clinic';

export const Route = createFileRoute('/_app/clinic')({
  validateSearch: clinicSearchSchema,
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/clinic'),
    'ClinicPage'
  )
});
