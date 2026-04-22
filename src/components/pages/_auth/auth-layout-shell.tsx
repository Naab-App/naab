import { Suspense, lazy, useRef, type MouseEvent, type RefObject } from 'react';
import { Outlet } from '@tanstack/react-router';
import { GuestQuickActions } from '@/components/pages/_auth/guest-quick-actions';
import { cn } from '@/utils/common/cn';

const LazyQuickActions = lazy(() =>
  import('@/components/common/quick-actions/quick-actions').then((module) => ({
    default: module.QuickActions
  }))
);

export interface AuthLayoutShellProps {
  showSignOut?: boolean;
  onSignOut?: () => void;
  isSigningOut?: boolean;
  quickActionsMode?: 'full' | 'guest' | 'none';
}

function GuestBackdrop() {
  return (
    <div className="absolute inset-0 isolate pointer-events-none overflow-hidden">
      <div className="absolute inset-x-0 top-0 mx-auto size-[180px] -translate-y-1/2 scale-x-[2.25] opacity-25">
        <div className="absolute inset-0 rounded-full bg-primary blur-[56px]" />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(46,106,205,0.08),transparent_34%)]" />
      <div
        className="absolute inset-y-0 inset-x-0 mx-auto w-[1200px] opacity-80 [mask-image:radial-gradient(ellipse_65%_26%_at_50%_-2%,black_10%,transparent_90%)]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgb(203 213 225 / 0.9) 1px, transparent 1px), linear-gradient(to bottom, rgb(203 213 225 / 0.9) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }}
      />
    </div>
  );
}

function InteractiveBackdrop(props: {
  containerRef: RefObject<HTMLDivElement | null>;
}) {
  const { containerRef } = props;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) {
      return;
    }

    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    containerRef.current.style.setProperty('--mouse-x', `${x}px`);
    containerRef.current.style.setProperty('--mouse-y', `${y}px`);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="absolute inset-0 isolate pointer-events-none overflow-hidden"
    >
      <div className="absolute inset-x-0 top-0 mx-auto size-[200px] -translate-y-1/2 scale-x-[2.5] opacity-30 transition-transform duration-1000 ease-out group-hover:scale-x-[3]">
        <div className="absolute inset-0 blur-[60px] bg-primary rounded-full" />
      </div>
      <div className="absolute inset-y-0 inset-x-0 mx-auto w-[1200px] mask-intersect mask-[linear-gradient(black,transparent_320px),linear-gradient(90deg,transparent,black_5%,black_95%,transparent)]">
        <svg
          className="pointer-events-none absolute inset-0 text-slate-300 dark:text-white/10 dark:opacity-70"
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
      <div
        className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          maskImage:
            'radial-gradient(300px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), black 0%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(300px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), black 0%, transparent 100%)'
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
  );
}

export function AuthLayoutShell(props: AuthLayoutShellProps) {
  const containerRef = useRef<HTMLDivElement>(null);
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
      className={cn(
        'relative flex justify-center items-center min-h-dvh bg-background-base overflow-hidden',
        !isGuestMode && 'group'
      )}
    >
      {props.quickActionsMode === 'guest' ? (
        <GuestQuickActions />
      ) : props.quickActionsMode !== 'none' ? (
        <Suspense fallback={null}>
          <LazyQuickActions
            showSignOut={props.showSignOut}
            onSignOut={props.onSignOut}
            isSigningOut={props.isSigningOut}
          />
        </Suspense>
      ) : null}
      {isGuestMode ? (
        <GuestBackdrop />
      ) : (
        <InteractiveBackdrop containerRef={containerRef} />
      )}
      <div className="relative z-10 w-full flex justify-center">
        <Outlet />
      </div>
    </main>
  );
}
