import { Outlet } from '@tanstack/react-router';
import shadowShaderSrc from '@/assets/pages/_auth/shadow-shader.webp';
import { QuickActions } from '@/components/common/quick-actions';
import { GuestQuickActions } from '@/components/pages/_auth/guest-quick-actions';
import { useAuthShaderBackground } from '@/hooks/pages/_auth/auth-shader-background';
import { cn } from '@/utils/common/cn';

interface AuthLayoutShellProps {
  showSignOut?: boolean;
  onSignOut?: () => void;
  isSigningOut?: boolean;
  quickActionsMode?: 'full' | 'guest' | 'none';
}

function AuthShaderBackground() {
  const authShaderBackground = useAuthShaderBackground(shadowShaderSrc);
  const backgroundStyle = {
    backgroundImage: `url("${shadowShaderSrc}")`
  };
  const shaderLayerClassName =
    'absolute inset-0 bg-cover bg-center bg-no-repeat';

  return (
    <div
      className={cn(
        'absolute inset-0 z-0 pointer-events-none transition-opacity duration-1000 ease-out',
        authShaderBackground.isLoaded ? 'opacity-100' : 'opacity-0'
      )}
    >
      <div className={shaderLayerClassName} style={backgroundStyle} />
      <div className={shaderLayerClassName} style={backgroundStyle} />
      <div
        className={cn(shaderLayerClassName, 'scale-y-[-1] opacity-60')}
        style={backgroundStyle}
      />
    </div>
  );
}

export function AuthLayoutShell(props: AuthLayoutShellProps) {
  const isGuestMode = props.quickActionsMode === 'guest';
  const guestTypographyStyle = isGuestMode
    ? {
        fontFamily:
          "var(--guest-auth-font-family, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Tahoma, Arial, sans-serif)"
      }
    : undefined;

  return (
    <main
      style={guestTypographyStyle}
      className="relative flex justify-center items-center min-h-dvh bg-background-base overflow-hidden"
    >
      <AuthShaderBackground />
      {props.quickActionsMode === 'guest' ? (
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
