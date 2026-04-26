import { Suspense, lazy, useEffect, useState } from 'react';
import { scheduleAfterFirstPaint } from '@/lib/common/schedule-after-first-paint';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';

const LazyPaymentDialog = lazy(() =>
  import('@/components/dialogts/core/payment-dialog/payment-dialog').then(
    (module) => ({
      default: module.PaymentDialog
    })
  )
);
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
      <Suspense fallback={null}>
        <LazyPaymentDialog paymentDialog={paymentDialog} />
        {isLayoutManagersReady ? <LazyDeferredLayoutManagers /> : null}
      </Suspense>
    </>
  );
}
