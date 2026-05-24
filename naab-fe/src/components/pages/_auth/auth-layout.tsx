import { appEnv } from '@/config/env';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthLayoutShell } from '@/components/pages/_auth/auth-layout-shell';
import { SetupAuthLayout } from '@/components/pages/_auth/setup-auth-layout';
import { useAuthLayoutInner } from '@/hooks/pages/_auth/auth-layout';

function AuthLayoutInner() {
  const authLayoutInner = useAuthLayoutInner();

  if (authLayoutInner.useGuestShell) {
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
