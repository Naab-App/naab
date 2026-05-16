import { staffSearchSchema } from '@/schemas/routes/_app/staff';
import { createFileRoute } from '@tanstack/react-router';
import { StaffPage } from '@/pages/_app/staff';
import {
  createStaticRouteDataLoader,
  staticRouteDataLoaderDeps
} from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/staff')({
  component: StaffPage,
  loader: createStaticRouteDataLoader('/staff'),
  loaderDeps: staticRouteDataLoaderDeps,
  validateSearch: staffSearchSchema
});
