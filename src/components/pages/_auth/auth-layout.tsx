import { Suspense, lazy } from 'react';
import { appEnv } from '@/config/env';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { useRouterState } from '@tanstack/react-router';
import { AuthLayoutShell } from '@/components/pages/_auth/auth-layout-shell';
import {
  isAuthBootstrapRoute,
  isAuthGuestBootstrapRoute
} from '@/utils/core/auth-bootstrap-paths';

const LazySetupAuthLayout = lazy(() =>
  import('@/components/pages/_auth/setup-auth-layout').then((module) => ({
    default: module.SetupAuthLayout
  }))
);

function AuthLayoutInner() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });

  if (isAuthBootstrapRoute(pathname) && isAuthGuestBootstrapRoute(pathname)) {
    return <AuthLayoutShell quickActionsMode="guest" />;
  }

  return (
    <Suspense fallback={<AuthLayoutShell />}>
      <LazySetupAuthLayout />
    </Suspense>
  );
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
