import { settingsSearchSchema } from '@/schemas/routes/_app/settings';
import { createFileRoute } from '@tanstack/react-router';
import { SettingsPage } from '@/pages/_app/settings';

// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';

export const Route = createFileRoute('/_app/settings')({
  // loader: createAppTableRouteLoader('/settings'),
  component: SettingsPage,
  validateSearch: settingsSearchSchema
});
