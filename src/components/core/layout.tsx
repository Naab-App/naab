import { lazy, useEffect, useState } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { PaymentDialog } from '@/components/dialogts/core/payment-dialog/payment-dialog';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';

const LazyDeferredLayoutManagers = lazy(() =>
  import('@/components/core/deferred-layout-managers').then((module) => ({
    default: module.DeferredLayoutManagers
  }))
);

export function Layout() {
  const [isLayoutManagersReady, setIsLayoutManagersReady] = useState(false);
  const paymentDialog = usePaymentDialog();

  useEffect(() => {
    const cancelSchedule = scheduleAfterFirstPaint(() => {
      setIsLayoutManagersReady(true);
    });

    return cancelSchedule;
  }, []);

  return (
    <>
      <DeferredLazyRender isOpen={paymentDialog.isOpen} keepMountedAfterOpen>
        <PaymentDialog paymentDialog={paymentDialog} />
      </DeferredLazyRender>
      <DeferredLazyRender isOpen={isLayoutManagersReady}>
        {isLayoutManagersReady ? <LazyDeferredLayoutManagers /> : null}
      </DeferredLazyRender>
    </>
  );
}
