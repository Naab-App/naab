import { appEnv } from '@/config/env';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Outlet } from '@tanstack/react-router';
import { QuickActions } from '@/components/common/quick-actions/quick-actions';
import { useAuthLayout } from '@/hooks/pages/_auth/auth-layout';

export function AuthLayout() {
  const authLayout = useAuthLayout();

  return (
    <GoogleOAuthProvider clientId={appEnv.VITE_GOOGLE_OAUTH_CLIENT_ID}>
      <main className="flex justify-center items-center min-h-dvh">
        <QuickActions
          showSignOut={authLayout.shouldShowSignOut}
          onSignOut={authLayout.handleSignOut}
          isSigningOut={authLayout.isLoggingOut}
        />
        <div className="absolute inset-0 isolate overflow-hidden bg-background-base">
          <div className="absolute start-1/2 top-6 size-[80px] -translate-x-1/2 -translate-y-1/2 scale-x-[1.6] mix-blend-overlay">
            <div className="absolute -inset-16 mix-blend-overlay blur-[50px] saturate-[2] bg-primary" />
            <div className="absolute -inset-16 mix-blend-overlay blur-[50px] saturate-[2] bg-primary" />
          </div>
          <div className="absolute start-1/2 top-6 size-[80px] -translate-x-1/2 -translate-y-1/2 scale-x-[1.6] opacity-10">
            <div className="absolute -inset-16 mix-blend-overlay blur-[50px] saturate-[2] bg-primary" />
          </div>
          <div className="absolute inset-y-0 start-1/2 w-[1200px] -translate-x-1/2 mask-intersect mask-[linear-gradient(black,transparent_320px),linear-gradient(90deg,transparent,black_5%,black_95%,transparent)]">
            <svg
              className="pointer-events-none absolute inset-0 text-neutral-200 dark:text-white/10 dark:opacity-70"
              width="100%"
              height="100%"
            >
              <defs>
                <pattern
                  id="grid-_r_17_"
                  x="-0.25"
                  y="-1"
                  width="60"
                  height="60"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 60 0 L 0 0 0 60"
                    fill="transparent"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect fill="url(#grid-_r_17_)" width="100%" height="100%" />
            </svg>
          </div>
        </div>
        <Outlet />
      </main>
    </GoogleOAuthProvider>
  );
}
