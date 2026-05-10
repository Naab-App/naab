import { allergiesSearchSchema } from '@/schemas/routes/_app/allergies';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/allergies')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/allergies'),
    'AllergiesPage'
  ),
  validateSearch: allergiesSearchSchema
});
