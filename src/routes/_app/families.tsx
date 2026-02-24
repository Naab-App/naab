import { familiesSearchSchema } from '@/schemas/routes/_app/families';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/families';

export const Route = createFileRoute('/_app/families')({
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/families'),
    'FamiliesPage'
  ),
  validateSearch: familiesSearchSchema
});
