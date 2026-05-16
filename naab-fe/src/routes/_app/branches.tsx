import { branchesSearchSchema } from '@/schemas/routes/_app/branches';
import { createFileRoute } from '@tanstack/react-router';
import { BranchesPage } from '@/pages/_app/branches';
import {
  createStaticRouteDataLoader,
  staticRouteDataLoaderDeps
} from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/branches')({
  component: BranchesPage,
  loader: createStaticRouteDataLoader('/branches'),
  loaderDeps: staticRouteDataLoaderDeps,
  validateSearch: branchesSearchSchema
});
