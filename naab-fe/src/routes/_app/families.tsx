import { familiesSearchSchema } from '@/schemas/routes/_app/families';
import { createFileRoute } from '@tanstack/react-router';
import { FamiliesPage } from '@/pages/_app/families';
import {
  createStaticRouteDataLoader,
  staticRouteDataLoaderDeps
} from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/families')({
  component: FamiliesPage,
  loader: createStaticRouteDataLoader('/families'),
  loaderDeps: staticRouteDataLoaderDeps,
  validateSearch: familiesSearchSchema
});
