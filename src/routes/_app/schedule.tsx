import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/schedule';

export const Route = createFileRoute('/_app/schedule')({
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/schedule'),
    'SchedulePage'
  )
});
