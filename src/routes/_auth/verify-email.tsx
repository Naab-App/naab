import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { verifyEmailSearchSchema } from '@/schemas/routes/_auth/verify-email';
import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_auth/verify-email')({
  validateSearch: verifyEmailSearchSchema,
  beforeLoad: async ({ search }) => {
    let email = search.email;
    if (!email) {
      const session = await queryClient.fetchQuery({
        ...api.auth.queryOptions.session(),
        queryFn: api.auth.functions.getFreshSession,
        staleTime: 0,
        retry: false
      });
      email = session?.data?.user?.email;
    }

    if (!email) {
      throw redirect({
        to: '/sign-in',
        replace: true
      });
    }

    throw redirect({
      to: '/verify-otp',
      search: {
        email,
        type: 'email-verification',
        invitationId: search.invitationId
      },
      replace: true
    });
  }
});
