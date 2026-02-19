import { treatmentsSearchSchema } from '@/schemas/routes/_app/treatments';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/treatments';

export const Route = createFileRoute('/_app/treatments')({
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/treatments'),
    'TreatmentsPage'
  ),
  validateSearch: treatmentsSearchSchema
});
