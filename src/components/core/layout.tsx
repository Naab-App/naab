import { useEffect, useState } from 'react';
import { scheduleAfterFirstPaint } from '@/lib/schedule-after-first-paint';
import { DeferredLayoutManagers } from '@/components/core/deferred-layout-managers';
import { PaymentDialog } from '@/components/dialogts/core/payment-dialog/payment-dialog';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';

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
      <PaymentDialog paymentDialog={paymentDialog} />
      {isLayoutManagersReady ? <DeferredLayoutManagers /> : null}
    </>
  );
}
