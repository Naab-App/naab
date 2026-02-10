import { createFileRoute, redirect } from '@tanstack/react-router';

import { verifyEmailSearchSchema } from '@/schemas/routes/_auth/verify-email';

export const Route = createFileRoute('/_auth/verify-email')({
  validateSearch: verifyEmailSearchSchema,
  beforeLoad: ({ search }) => {
    throw redirect({
      to: '/verify-otp',
      search: {
        email: search.email,
        type: 'email-verification',
        invitationId: search.invitationId
      }
    });
  }
});
