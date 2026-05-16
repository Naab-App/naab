import { settingsSearchSchema } from '@/schemas/routes/_app/settings';
import { createFileRoute } from '@tanstack/react-router';
import { SettingsPage } from '@/pages/_app/settings';
import {
  createStaticRouteDataLoader,
  staticRouteDataLoaderDeps
} from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/settings')({
  component: SettingsPage,
  loader: createStaticRouteDataLoader('/settings'),
  loaderDeps: staticRouteDataLoaderDeps,
  validateSearch: settingsSearchSchema
});
