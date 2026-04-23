import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import type { InvoiceListItem } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { fetchInvoiceDetails } from '@/lib/convex/imperative/fetch-invoice';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { parseNumeric } from '@/utils/common/currency';
import { previewPaymentReceipt } from '@/utils/pages/sales';

function isPrintablePayment(payment: {
  sourceType?: string;
  isReadOnly?: boolean;
}) {
  return !payment.isReadOnly && payment.sourceType !== 'patient_balance';
}

export type UsePaymentDetailsDialogHook = ReturnType<
  typeof usePaymentDetailsDialog
>;

export function usePaymentDetailsDialog() {
  const authedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    authedQuerySkip ? 'skip' : {}
  );
  const [isOpen, setIsOpen] = useState(false);
  const [invoice, setInvoice] = useState<InvoiceListItem | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  const shouldFetchDetail = isOpen && !!invoice?.id;
  const invoiceDetailArgs = useMemo(() => {
    if (
      authedQuerySkip ||
      !activeClinic?.id ||
      !shouldFetchDetail ||
      !invoice?.id
    ) {
      return 'skip' as const;
    }

    return { clinicId: activeClinic.id, invoiceId: invoice.id };
  }, [authedQuerySkip, activeClinic?.id, shouldFetchDetail, invoice?.id]);
  const invoiceDetail = useQuery(
    convexApi.invoices.getDetailed,
    invoiceDetailArgs
  );
  const invoiceDetailPending =
    !authedQuerySkip &&
    shouldFetchDetail &&
    invoiceDetail === undefined;

  const invoiceSnapshot =
    (invoiceDetail as InvoiceListItem | null) ?? invoice;

  const subtotal = invoiceSnapshot
    ? parseNumeric(invoiceSnapshot.totalAmount)
    : 0;
  const discount = 0;
  const total = Math.max(0, subtotal - discount);
  const paidAmount = invoiceSnapshot
    ? parseNumeric(invoiceSnapshot.paidAmount)
    : 0;

  const payments =
    invoiceDetail?.payments?.filter(isPrintablePayment) ?? [];
  const latestPayment = payments.reduce<null | { receivedAt: string }>(
    (latest, current) => {
      if (!latest) return current;

      return new Date(current.receivedAt).getTime() >
        new Date(latest.receivedAt).getTime()
        ? current
        : latest;
    },
    null
  );

  const paidAt = latestPayment
    ? new Date(latestPayment.receivedAt)
    : invoiceSnapshot
      ? new Date(invoiceSnapshot.updatedAt)
      : new Date();

  const openDialog = useCallback(
    (invoiceData: InvoiceListItem) => {
      void (async () => {
        try {
          const freshInvoice = await fetchInvoiceDetails(invoiceData.id);
          setInvoice(freshInvoice as InvoiceListItem);
        } catch {
          setInvoice(invoiceData);
        }
        setIsOpen(true);
      })();
    },
    []
  );

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handlePrintReceipt = useCallback(async () => {
    if (!invoiceSnapshot) return;

    setIsPrinting(true);
    try {
      await previewPaymentReceipt({
        invoice: invoiceSnapshot
      });
    } catch (error) {
      console.error('Failed to preview payment receipt PDF:', error);
    } finally {
      setIsPrinting(false);
    }
  }, [invoiceSnapshot]);

  return {
    isOpen,
    invoice: invoiceSnapshot,
    subtotal,
    discount,
    total,
    paidAmount,
    paidAt,
    isPrinting,
    isLoading: invoiceDetailPending,
    openDialog,
    closeDialog,
    handlePrintReceipt
  };
}
