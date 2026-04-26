import { preloadSettingsRoute } from '@/lib/routing/app-route-preloaders';
import { settingsSearchSchema } from '@/schemas/routes/_app/settings';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/settings')({
  loader: ({ context }) => preloadSettingsRoute(context.queryClient),
  component: lazyRouteComponent(
    () => import('@/pages/_app/settings'),
    'SettingsPage'
  ),
  validateSearch: settingsSearchSchema
});
