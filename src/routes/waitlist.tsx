import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { preloadWaitlistMockImages } from '@/utils/pages/waitlist/preload-waitlist-mock-images';

export const Route = createFileRoute('/waitlist')({
  loader: () => preloadWaitlistMockImages(),
  component: lazyRouteComponent(
    () => import('@/pages/waitlist/waitlist-page'),
    'WaitlistPage'
  )
});
