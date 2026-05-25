import { branchesSearchSchema } from '@/schemas/routes/_app/branches';
import { createFileRoute } from '@tanstack/react-router';
import { BranchesPage } from '@/pages/_app/branches';

// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';

export const Route = createFileRoute('/_app/branches')({
  // loader: createAppTableRouteLoader('/branches'),
  component: BranchesPage,
  validateSearch: branchesSearchSchema
});
