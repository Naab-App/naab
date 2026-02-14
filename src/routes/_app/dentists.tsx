import { dentistsSearchSchema } from '@/schemas/routes/_app/dentists';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/dentists';

export const Route = createFileRoute('/_app/dentists')({
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/dentists'),
    'DentistsPage'
  ),
  validateSearch: dentistsSearchSchema
});
