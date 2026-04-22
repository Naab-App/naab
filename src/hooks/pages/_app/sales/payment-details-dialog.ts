import { useCallback, useState } from 'react';
import { api } from '@/lib/app-data';
import type { InvoiceListItem } from '@/lib/domain-types/invoices';
import { useQueryClient } from '@/lib/react-query-compat';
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
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [invoice, setInvoice] = useState<InvoiceListItem | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  const shouldFetchDetail = isOpen && !!invoice?.id;
  const invoiceDetailQuery = api.invoices.hooks.useGetInvoice(
    invoice?.id ?? '',
    {
      enabled: shouldFetchDetail,
      staleTime: 0,
      refetchOnMount: 'always'
    }
  );

  const invoiceSnapshot =
    (invoiceDetailQuery.data as InvoiceListItem | null) ?? invoice;

  const subtotal = invoiceSnapshot
    ? parseNumeric(invoiceSnapshot.totalAmount)
    : 0;
  const discount = 0;
  const total = Math.max(0, subtotal - discount);
  const paidAmount = invoiceSnapshot
    ? parseNumeric(invoiceSnapshot.paidAmount)
    : 0;

  const payments =
    invoiceDetailQuery.data?.payments?.filter(isPrintablePayment) ?? [];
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
          const freshInvoice = await queryClient.fetchQuery({
            queryKey: api.invoices.keys.detail(invoiceData.id),
            queryFn: () => api.invoices.functions.getInvoice(invoiceData.id),
            staleTime: 0
          });
          setInvoice(freshInvoice as InvoiceListItem);
        } catch {
          setInvoice(invoiceData);
        }
        setIsOpen(true);
      })();
    },
    [queryClient]
  );

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handlePrintReceipt = useCallback(async () => {
    if (!invoiceSnapshot) return;

    setIsPrinting(true);
    try {
      await previewPaymentReceipt({
        invoice: invoiceSnapshot,
        queryClient
      });
    } catch (error) {
      console.error('Failed to preview payment receipt PDF:', error);
    } finally {
      setIsPrinting(false);
    }
  }, [invoiceSnapshot, queryClient]);

  return {
    isOpen,
    invoice: invoiceSnapshot,
    subtotal,
    discount,
    total,
    paidAmount,
    paidAt,
    isPrinting,
    isLoading: shouldFetchDetail && invoiceDetailQuery.isPending,
    openDialog,
    closeDialog,
    handlePrintReceipt
  };
}
