import { useEffect, useState } from 'react';
import { scheduleAfterFirstPaint } from '@/lib/schedule-after-first-paint';
import { DeferredLayoutManagers } from '@/components/core/deferred-layout-managers';
import { Toaster } from '@/components/ui/sonner';

export function Layout() {
  const [isLayoutManagersReady, setIsLayoutManagersReady] = useState(false);

  useEffect(() => {
    const cancelSchedule = scheduleAfterFirstPaint(() => {
      setIsLayoutManagersReady(true);
    });

    return cancelSchedule;
  }, []);

  return (
    <>
      <Toaster />
      {isLayoutManagersReady ? <DeferredLayoutManagers /> : null}
    </>
  );
}
