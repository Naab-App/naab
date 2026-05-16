import { reportsSearchSchema } from '@/schemas/routes/_app/reports';
import { createFileRoute } from '@tanstack/react-router';
import { ReportsPage } from '@/pages/_app/reports';
import {
  createStaticRouteDataLoader,
  staticRouteDataLoaderDeps
} from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/reports')({
  component: ReportsPage,
  loader: createStaticRouteDataLoader('/reports'),
  loaderDeps: staticRouteDataLoaderDeps,
  validateSearch: reportsSearchSchema
});
