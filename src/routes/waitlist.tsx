import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { guardWaitlistRoute } from '@/utils/core/route-guards';

export const Route = createFileRoute('/waitlist')({
  beforeLoad: guardWaitlistRoute,
  component: lazyRouteComponent(
    () => import('@/pages/waitlist/waitlist-page'),
    'WaitlistPage'
  )
});
