import { waitForAuthenticatedConvexAuthSession } from '@/lib/convex/auth-session';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex/convex-setup-entry';
import type { AnyRouter } from '@tanstack/react-router';

interface NavigateAfterAuthenticatedSignInOptions {
  router: AnyRouter;
  incompleteMessage?: string;
}

export async function navigateAfterAuthenticatedSignIn(
  options: NavigateAfterAuthenticatedSignInOptions
): Promise<void> {
  const session = await waitForAuthenticatedConvexAuthSession();
  if (!session.isAuthenticated) {
    throw new Error(
      options.incompleteMessage ?? 'Sign-in did not complete'
    );
  }

  const target = await resolveConvexSetupEntryPath();
  await options.router.navigate({
    to: target,
    replace: true
  });
}
