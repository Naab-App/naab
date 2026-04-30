import { Suspense, lazy, useEffect, useState } from 'react';
import { Outlet } from '@tanstack/react-router';
import { useAuthStore } from '@/stores/auth';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';

const FULL_APP_CHROME_DELAY_MS = 15_000;

const LazyAppShellChrome = lazy(() =>
  import('@/components/pages/_app/app-shell-chrome').then((module) => ({
    default: module.AppShellChrome
  }))
);

function useDeferredAppChrome() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (isReady) {
      return;
    }

    const showChrome = () => setIsReady(true);
    const cancelSchedule = scheduleAfterFirstPaint(
      showChrome,
      5000,
      FULL_APP_CHROME_DELAY_MS
    );
    const pointerOptions: AddEventListenerOptions = {
      once: true,
      passive: true
    };

    window.addEventListener('pointerdown', showChrome, pointerOptions);
    window.addEventListener('touchstart', showChrome, pointerOptions);
    window.addEventListener('focusin', showChrome, { once: true });
    window.addEventListener('keydown', showChrome, { once: true });

    return () => {
      cancelSchedule();
      window.removeEventListener('pointerdown', showChrome);
      window.removeEventListener('touchstart', showChrome);
      window.removeEventListener('focusin', showChrome);
      window.removeEventListener('keydown', showChrome);
    };
  }, [isReady]);

  return isReady;
}

export function AppShell() {
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const isChromeReady = useDeferredAppChrome();

  if (isLoggingOut) {
    return (
      <main className="flex overflow-y-hidden h-dvh items-center justify-center">
        <div className="h-1 w-32 rounded-full bg-muted animate-pulse" />
      </main>
    );
  }

  if (isChromeReady) {
    return (
      <Suspense fallback={<Outlet />}>
        <LazyAppShellChrome>
          <Outlet />
        </LazyAppShellChrome>
      </Suspense>
    );
  }

  return (
    <main className="flex h-dvh min-h-0 min-w-0 flex-col overflow-x-hidden overflow-y-auto bg-background-base">
      <Outlet />
    </main>
  );
}
