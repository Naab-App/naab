import { createFileRoute } from '@tanstack/react-router';

import { SettingsPage } from '@/pages/_app/settings';
import { settingsSearchSchema } from '@/schemas/routes/_app/settings';

export const Route = createFileRoute('/_app/settings')({
  component: SettingsPage,
  validateSearch: settingsSearchSchema
});
