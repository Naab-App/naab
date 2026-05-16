import { treasurySearchSchema } from '@/schemas/routes/_app/treasury';
import { createFileRoute } from '@tanstack/react-router';
import { TreasuryPage } from '@/pages/_app/treasury';
import {
  createStaticRouteDataLoader,
  staticRouteDataLoaderDeps
} from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/treasury')({
  validateSearch: treasurySearchSchema,
  component: TreasuryPage,
  loader: createStaticRouteDataLoader('/treasury'),
  loaderDeps: staticRouteDataLoaderDeps
});
