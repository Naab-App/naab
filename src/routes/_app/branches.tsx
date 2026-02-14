import { branchesSearchSchema } from '@/schemas/routes/_app/branches';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/branches';

export const Route = createFileRoute('/_app/branches')({
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/branches'),
    'BranchesPage'
  ),
  validateSearch: branchesSearchSchema
});
