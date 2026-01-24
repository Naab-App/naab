import { verifyOtpSearchSchema } from '@/schemas/routes/_auth/verify-otp';
import { createFileRoute, redirect } from '@tanstack/react-router';

import { VerifyOtpPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/verify-otp')({
  component: VerifyOtpPage,
  validateSearch: verifyOtpSearchSchema,
  beforeLoad: ({ search }) => {
    const isTwoFactorFlow = search.type === 'two-factor';
    if (!search.email && !isTwoFactorFlow) {
      throw redirect({ to: '/sign-in' });
    }
  },
  staticData: {
    noProtection: true
  }
});
