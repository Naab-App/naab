import { medicinesSearchSchema } from '@/schemas/routes/_app/medicines';
import { createFileRoute } from '@tanstack/react-router';
import { MedicinesPage } from '@/pages/_app/medicines';
import {
  createStaticRouteDataLoader,
  staticRouteDataLoaderDeps
} from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/medicines')({
  component: MedicinesPage,
  loader: createStaticRouteDataLoader('/medicines'),
  loaderDeps: staticRouteDataLoaderDeps,
  validateSearch: medicinesSearchSchema
});
