import { useEffect, useState } from 'react';
import { DeferredLayoutManagers } from '@/components/core/deferred-layout-managers';
import { PaymentDialog } from '@/components/dialogts/core/payment-dialog/payment-dialog';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';

export function Layout() {
  const [isLayoutManagersReady, setIsLayoutManagersReady] = useState(false);
  const paymentDialog = usePaymentDialog();

  useEffect(() => {
    setIsLayoutManagersReady(true);
  }, []);

  return (
    <>
      <PaymentDialog paymentDialog={paymentDialog} />
      {isLayoutManagersReady ? <DeferredLayoutManagers /> : null}
    </>
  );
}
