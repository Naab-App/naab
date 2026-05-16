import { appEnv } from '@/config/env';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { useRouterState } from '@tanstack/react-router';
import { AuthLayoutShell } from '@/components/pages/_auth/auth-layout-shell';
import { SetupAuthLayout } from '@/components/pages/_auth/setup-auth-layout';
import { useAuthenticatedGuestRedirect } from '@/hooks/pages/_auth/auth-layout';
import {
  isAuthBootstrapRoute,
  isAuthGuestBootstrapRoute
} from '@/utils/core/auth-bootstrap-paths';

function AuthLayoutInner() {
  useAuthenticatedGuestRedirect();

  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });

  if (isAuthBootstrapRoute(pathname) && isAuthGuestBootstrapRoute(pathname)) {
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
