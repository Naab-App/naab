import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/waitlist')({
  component: lazyRouteComponent(
    () => import('@/pages/waitlist/waitlist-page'),
    'WaitlistPage'
  )
});
