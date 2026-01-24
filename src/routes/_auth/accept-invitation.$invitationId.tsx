import { createFileRoute } from '@tanstack/react-router';

import { AcceptInvitationPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/accept-invitation/$invitationId')({
  component: AcceptInvitationPage,
  staticData: {
    noProtection: true
  }
});
