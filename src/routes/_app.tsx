import {
  Outlet,
  createFileRoute,
  useRouterState
} from '@tanstack/react-router';
import { AppHeader } from '@/components/core/app-header';
import { ConvexAppShellLiveSubscribers } from '@/components/core/convex-app-shell-live-subscribers';
import { CurrencyConversionOverlay } from '@/components/core/currency-conversion-overlay/currency-conversion-overlay';
import { Sidebar } from '@/components/pages/_app/side-bar/sidebar';
import { useCurrencyConversionMonitor } from '@/hooks/core/currency-conversion-monitor';
import { useDocumentTitle } from '@/hooks/core/document-title';
import { useAuthStore } from '@/stores/auth';
import { cn } from '@/utils/common/cn';

export const Route = createFileRoute('/_app')({
  staleTime: 1000 * 60 * 5,
  component: RouteComponent
});

function RouteComponent() {
  useDocumentTitle();
  useCurrencyConversionMonitor();
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const shellScrollClass = useRouterState({
    select: (s) =>
      s.location.pathname === '/'
        ? 'app-shell-scroll-dashboard'
        : 'overflow-x-hidden overflow-y-auto'
  });

  if (isLoggingOut) {
    return (
      <main className="flex overflow-y-hidden h-dvh items-center justify-center">
        <div className="h-1 w-32 rounded-full bg-muted animate-pulse" />
      </main>
    );
  }

  return (
    <>
      <main className="flex h-dvh overflow-x-hidden overflow-y-hidden">
        <Sidebar />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-hidden">
          <AppHeader />
          <div
            className={cn(
              shellScrollClass,
              'flex min-h-0 min-w-0 flex-1 flex-col'
            )}
          >
            <Outlet />
          </div>
        </div>
      </main>
      <CurrencyConversionOverlay />
      <ConvexAppShellLiveSubscribers />
    </>
  );
}
