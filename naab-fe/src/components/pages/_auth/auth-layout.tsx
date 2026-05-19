import { appEnv } from '@/config/env';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { useRouterState } from '@tanstack/react-router';
import { AuthLayoutShell } from '@/components/pages/_auth/auth-layout-shell';
import { SetupAuthLayout } from '@/components/pages/_auth/setup-auth-layout';
import { getRouteType } from '@/constants/core/route-config';

function isGuestAuthRoute(pathname: string): boolean {
  return getRouteType(pathname) === 'guest';
}

function AuthLayoutInner() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });

  if (isGuestAuthRoute(pathname)) {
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
