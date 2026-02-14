import { settingsSearchSchema } from '@/schemas/routes/_app/settings';
import { createFileRoute } from '@tanstack/react-router';
import { SettingsPage } from '@/pages/_app/settings';
import { loader } from '@/utils/pages/_app/settings';

export const Route = createFileRoute('/_app/settings')({
  component: SettingsPage,
  validateSearch: settingsSearchSchema,
  loaderDeps: ({ search }) => ({ tab: search.tab }),
  loader: (ctx) => loader(ctx)
});
