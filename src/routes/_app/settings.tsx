import { settingsSearchSchema } from '@/schemas/routes/_app/settings';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/settings';

export const Route = createFileRoute('/_app/settings')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/settings'),
    'SettingsPage'
  ),
  validateSearch: settingsSearchSchema,
  loaderDeps: ({ search }) => ({ tab: search.tab }),
  loader: (ctx) => loader(ctx)
});
