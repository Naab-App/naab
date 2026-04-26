import {
  fetchFreshConvexAuthSession,
  getCachedConvexAuthSession
} from '@/lib/convex/auth-session';
import { verifyEmailSearchSchema } from '@/schemas/routes/_auth/verify-email';
import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_auth/verify-email')({
  validateSearch: verifyEmailSearchSchema,
  beforeLoad: async ({ search }) => {
    const cachedSession = getCachedConvexAuthSession();
    const freshSession =
      !search.email && !cachedSession?.user
        ? await fetchFreshConvexAuthSession()
        : null;
    const email =
      search.email ?? cachedSession?.user?.email ?? freshSession?.user?.email;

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
        type: 'email-verification'
      },
      replace: true
    });
  }
});
