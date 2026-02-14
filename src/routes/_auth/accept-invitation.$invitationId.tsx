import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_auth/accept-invitation/$invitationId')({
  component: lazyRouteComponent(
    () => import('@/pages/_auth/accept-invitation'),
    'AcceptInvitationPage'
  )
});
