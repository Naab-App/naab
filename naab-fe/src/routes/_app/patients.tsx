import { patientsSearchSchema } from '@/schemas/routes/_app/patients';
import { createFileRoute } from '@tanstack/react-router';
import { PatientsPage } from '@/pages/_app/patients';
import {
  createStaticRouteDataLoader,
  staticRouteDataLoaderDeps
} from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/patients')({
  component: PatientsPage,
  loader: createStaticRouteDataLoader('/patients'),
  loaderDeps: staticRouteDataLoaderDeps,
  validateSearch: patientsSearchSchema
});
