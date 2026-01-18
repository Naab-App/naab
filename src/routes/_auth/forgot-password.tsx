import { createFileRoute } from '@tanstack/react-router';

import { ForgotPasswordPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/forgot-password')({
  component: ForgotPasswordPage,
  staticData: {
    noProtection: true
  }
});
