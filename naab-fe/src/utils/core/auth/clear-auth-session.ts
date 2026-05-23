import { clearConvexAuthSession } from '@/lib/convex/auth-session';

export async function clearAuthSessionSafely(
  signOut: () => Promise<void>
): Promise<void> {
  try {
    await signOut();
  } catch {
    // Ignore sign-out failures while clearing local auth state.
  }

  clearConvexAuthSession();
}
