import { allergiesSearchSchema } from '@/schemas/routes/_app/allergies';
import { createFileRoute } from '@tanstack/react-router';
import { AllergiesPage } from '@/pages/_app/allergies';
import {
  createStaticRouteDataLoader,
  staticRouteDataLoaderDeps
} from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/allergies')({
  component: AllergiesPage,
  loader: createStaticRouteDataLoader('/allergies'),
  loaderDeps: staticRouteDataLoaderDeps,
  validateSearch: allergiesSearchSchema
});
