import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/schedule')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/schedule'),
    'SchedulePage'
  )
});
