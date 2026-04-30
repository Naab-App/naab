import { branchesSearchSchema } from '@/schemas/routes/_app/branches';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/branches')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/branches'),
    'BranchesPage'
  ),
  validateSearch: branchesSearchSchema
});
