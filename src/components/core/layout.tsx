import { useEffect, useState } from 'react';
import { scheduleAfterFirstPaint } from '@/lib/schedule-after-first-paint';
import { useRouterState } from '@tanstack/react-router';
import { DeferredLayoutManagers } from '@/components/core/deferred-layout-managers';
import { Toaster } from '@/components/ui/sonner';
import { getRouteType } from '@/constants/core/route-config';

export function Layout() {
  const [isLayoutManagersReady, setIsLayoutManagersReady] = useState(false);

  useEffect(() => {
    const cancelSchedule = scheduleAfterFirstPaint(() => {
      setIsLayoutManagersReady(true);
    });

    return cancelSchedule;
  }, []);

  const isAuthRoute = useRouterState({
    select: (state) => {
      const routeType = getRouteType(state.location.pathname);

      return routeType === 'guest' || routeType === 'setup';
    }
  });

  return (
    <>
      <Toaster />
      {!isAuthRoute &&
        (isLayoutManagersReady ? <DeferredLayoutManagers /> : null)}
    </>
  );
}
