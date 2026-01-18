import { verifyEmailSearchSchema } from '@/schemas/routes/_auth/verify-email';
import { createFileRoute, redirect } from '@tanstack/react-router';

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
  },
  staticData: {
    noProtection: true
  }
});
