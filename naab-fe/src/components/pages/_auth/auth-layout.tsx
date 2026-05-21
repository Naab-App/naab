import { appEnv } from '@/config/env';
import { isSignInSubmitInProgressActive } from '@/lib/convex/auth-session';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { useRouterState } from '@tanstack/react-router';
import { AuthLayoutShell } from '@/components/pages/_auth/auth-layout-shell';
import { SetupAuthLayout } from '@/components/pages/_auth/setup-auth-layout';
import { getRouteType } from '@/constants/core/route-config';
import { normalizePathname } from '@/utils/core/pathname';

function AuthLayoutInner() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const normalizedPathname = normalizePathname(pathname);
  const useGuestShell =
    isSignInSubmitInProgressActive() ||
    getRouteType(normalizedPathname) === 'guest';

  if (useGuestShell) {
    return <AuthLayoutShell quickActionsMode="guest" />;
  }

  return <SetupAuthLayout />;
}

export function AuthLayout() {
  if (!appEnv.VITE_ENABLE_GOOGLE_OAUTH) {
    return <AuthLayoutInner />;
  }

  return (
    <GoogleOAuthProvider clientId={appEnv.VITE_GOOGLE_OAUTH_CLIENT_ID}>
      <AuthLayoutInner />
    </GoogleOAuthProvider>
  );
}
