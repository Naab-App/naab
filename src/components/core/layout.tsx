import { useEffect, useState } from 'react';
import { scheduleAfterFirstPaint } from '@/lib/schedule-after-first-paint';
import { DeferredLayoutManagers } from '@/components/core/deferred-layout-managers';
import { PaymentDialogManager } from '@/components/dialogts/core/payment-dialog-manager';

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
      <PaymentDialogManager />
      {isLayoutManagersReady ? <DeferredLayoutManagers /> : null}
    </>
  );
}
