import { treatmentsSearchSchema } from '@/schemas/routes/_app/treatments';
import { createFileRoute } from '@tanstack/react-router';
import { TreatmentsPage } from '@/pages/_app/treatments';
import {
  createStaticRouteDataLoader,
  staticRouteDataLoaderDeps
} from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/treatments')({
  component: TreatmentsPage,
  loader: createStaticRouteDataLoader('/treatments'),
  loaderDeps: staticRouteDataLoaderDeps,
  validateSearch: treatmentsSearchSchema
});
