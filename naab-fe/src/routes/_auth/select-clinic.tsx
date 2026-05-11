import { warmSelectClinicRouteData } from '@/lib/routing/app-shell-data-warmers';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_auth/select-clinic')({
  loader: ({ context }) => warmSelectClinicRouteData(context.queryClient),
  component: lazyRouteComponent(
    () => import('@/pages/_auth/select-clinic'),
    'SelectClinicPage'
  )
});
