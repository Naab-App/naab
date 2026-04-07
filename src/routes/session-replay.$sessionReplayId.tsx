import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/session-replay/$sessionReplayId')({
  component: lazyRouteComponent(
    () => import('@/pages/session-replay/session-replay-page'),
    'SessionReplayPage'
  )
});
