import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_auth/oauth-callback')({
  component: lazyRouteComponent(
    () => import('@/pages/_auth/oauth-callback'),
    'OAuthCallbackPage'
  )
});
