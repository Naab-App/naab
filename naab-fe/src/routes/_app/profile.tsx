import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/profile')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/profile'),
    'ProfilePage'
  )
});
