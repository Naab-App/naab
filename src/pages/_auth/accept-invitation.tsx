import { AcceptInvitation } from '@/components/pages/_auth/accept-invitation';
import { useAcceptInvitation } from '@/hooks/pages/_auth';

export function AcceptInvitationPage() {
  const acceptInvitation = useAcceptInvitation();

  return <AcceptInvitation acceptInvitation={acceptInvitation} />;
}
