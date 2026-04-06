import { useRef } from 'react';
import { appEnv } from '@/config/env';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Outlet } from '@tanstack/react-router';
import { QuickActions } from '@/components/common/quick-actions/quick-actions';
import { useAuthLayout } from '@/hooks/pages/_auth/auth-layout';

export function AuthLayout() {
  const authLayout = useAuthLayout();
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    containerRef.current.style.setProperty('--mouse-x', `${x}px`);
    containerRef.current.style.setProperty('--mouse-y', `${y}px`);
  };

  return (
    <GoogleOAuthProvider clientId={appEnv.VITE_GOOGLE_OAUTH_CLIENT_ID}>
      <main
        ref={containerRef}
        onMouseMove={handleMouseMove}
        className="relative flex justify-center items-center min-h-dvh bg-background-base overflow-hidden group"
      >
        <QuickActions
          showSignOut={authLayout.shouldShowSignOut}
          onSignOut={authLayout.handleSignOut}
          isSigningOut={authLayout.isLoggingOut}
        />
        <div className="absolute inset-0 isolate pointer-events-none">
          {/* Soft Top Glow */}
          <div className="absolute inset-x-0 top-0 mx-auto size-[200px] -translate-y-1/2 scale-x-[2.5] opacity-30 transition-transform duration-1000 ease-out group-hover:scale-x-[3]">
            <div className="absolute inset-0 blur-[60px] bg-primary rounded-full" />
          </div>
          {/* Base Grid */}
          <div className="absolute inset-y-0 inset-x-0 mx-auto w-[1200px] mask-intersect mask-[linear-gradient(black,transparent_320px),linear-gradient(90deg,transparent,black_5%,black_95%,transparent)]">
            <svg
              className="pointer-events-none absolute inset-0 text-neutral-200 dark:text-white/10 dark:opacity-70"
              width="100%"
              height="100%"
            >
              <defs>
                <pattern
                  id="grid-base"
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
              <rect fill="url(#grid-base)" width="100%" height="100%" />
            </svg>
          </div>
          {/* Interactive Hover Grid */}
          <div
            className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            style={{
              WebkitMaskImage: `radial-gradient(300px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), black 0%, transparent 100%)`,
              maskImage: `radial-gradient(300px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), black 0%, transparent 100%)`
            }}
          >
            <div className="absolute inset-y-0 inset-x-0 mx-auto w-[1200px] mask-intersect mask-[linear-gradient(black,transparent_320px),linear-gradient(90deg,transparent,black_5%,black_95%,transparent)]">
              <svg
                className="pointer-events-none absolute inset-0 text-primary/10 dark:text-primary/5"
                width="100%"
                height="100%"
              >
                <defs>
                  <pattern
                    id="grid-hover"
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
                      strokeWidth="2"
                    />
                  </pattern>
                </defs>
                <rect fill="url(#grid-hover)" width="100%" height="100%" />
              </svg>
            </div>
          </div>
        </div>
        <div className="relative z-10 w-full flex justify-center">
          <Outlet />
        </div>
      </main>
    </GoogleOAuthProvider>
  );
}
