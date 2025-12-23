import { createFileRoute } from '@tanstack/react-router';

import { VerifyEmailPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/verify-email')({
  component: VerifyEmailPage,
  staticData: {
    noProtection: true
  }
});
