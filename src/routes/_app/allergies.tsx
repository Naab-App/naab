import { allergiesSearchSchema } from '@/schemas/routes/_app/allergies';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/allergies';

export const Route = createFileRoute('/_app/allergies')({
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/allergies'),
    'AllergiesPage'
  ),
  validateSearch: allergiesSearchSchema
});
