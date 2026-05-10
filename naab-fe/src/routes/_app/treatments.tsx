import { treatmentsSearchSchema } from '@/schemas/routes/_app/treatments';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/treatments')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/treatments'),
    'TreatmentsPage'
  ),
  validateSearch: treatmentsSearchSchema
});
