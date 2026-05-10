import { createFileRoute, redirect } from '@tanstack/react-router';
import { enableWaitlistAdminBypass } from '@/utils/core/waitlist-admin-bypass';

export const Route = createFileRoute('/iamadmin')({
  beforeLoad: () => {
    enableWaitlistAdminBypass();
    throw redirect({ to: '/', replace: true });
  }
});
