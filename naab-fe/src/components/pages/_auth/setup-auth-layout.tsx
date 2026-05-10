import { AuthLayoutShell } from '@/components/pages/_auth/auth-layout-shell';
import { useAuthLayout } from '@/hooks/pages/_auth/auth-layout';

export function SetupAuthLayout() {
  const authLayout = useAuthLayout();

  return (
    <AuthLayoutShell
      showSignOut={authLayout.shouldShowSignOut}
      onSignOut={authLayout.handleSignOut}
      isSigningOut={authLayout.isLoggingOut}
    />
  );
}
