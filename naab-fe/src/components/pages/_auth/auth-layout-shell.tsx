import { Outlet } from '@tanstack/react-router';
import { QuickActions } from '@/components/common/quick-actions';
import { AuthShaderBackground } from '@/components/pages/_auth/auth-shader-background';
import { GuestQuickActions } from '@/components/pages/_auth/guest-quick-actions';
import { useAuthLayoutShell } from '@/hooks/pages/_auth/auth-layout-shell';

interface AuthLayoutShellProps {
  showSignOut?: boolean;
  onSignOut?: () => void;
  isSigningOut?: boolean;
  quickActionsMode?: 'full' | 'guest' | 'none';
}

export function AuthLayoutShell(props: AuthLayoutShellProps) {
  const authLayoutShell = useAuthLayoutShell(props);

  return (
    <main
      style={authLayoutShell.guestTypographyStyle}
      className="relative flex justify-center items-center min-h-dvh bg-background-base overflow-hidden"
    >
      <AuthShaderBackground />
      {authLayoutShell.isGuestMode ? (
        <GuestQuickActions />
      ) : props.quickActionsMode !== 'none' ? (
        <QuickActions
          showSignOut={props.showSignOut}
          onSignOut={props.onSignOut}
          isSigningOut={props.isSigningOut}
        />
      ) : null}
      <div className="relative z-10 w-full flex justify-center">
        <Outlet />
      </div>
    </main>
  );
}
