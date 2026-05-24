import { useCallback, useMemo, useState } from 'react';
import {
  type InvoiceListItem,
  hooks as invoiceHooks
} from '@/lib/convex/data/invoices';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  type InvoiceTreatment,
  mapInvoiceTreatmentsForTable
} from '@/hooks/pages/_app/sales/payment-dialog';
import { parseNumeric } from '@/utils/common/currency';
import { resolveInvoicePaidAtDisplay } from '@/utils/pages/_app/sales/invoice-payment-utils';
import { previewPaymentReceiptOnDemand as previewPaymentReceipt } from '@/utils/pages/_app/sales/preview-payment-loader';

export type UsePaymentDetailsDialogHook = ReturnType<
  typeof usePaymentDetailsDialog
>;

export function usePaymentDetailsDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [invoice, setInvoice] = useState<InvoiceListItem | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const invoiceDetailQuery = invoiceHooks.useGetInvoice(invoice?.id ?? '', {
    enabled: isOpen && !!invoice?.id
  });

  const invoiceSnapshot =
    (invoiceDetailQuery.data as InvoiceListItem | undefined) ?? invoice;
  const invoiceDetailPending =
    isOpen && !!invoice?.id && invoiceDetailQuery.isPending;

  const subtotal = invoiceSnapshot
    ? parseNumeric(invoiceSnapshot.totalAmount)
    : 0;
  const discount = 0;
  const total = Math.max(0, subtotal - discount);
  const paidAmount = invoiceSnapshot
    ? parseNumeric(invoiceSnapshot.paidAmount)
    : 0;

  const treatments: InvoiceTreatment[] = useMemo(
    () => mapInvoiceTreatmentsForTable(invoiceSnapshot),
    [invoiceSnapshot]
  );

  const { paidAt, showPaidAtTime } = useMemo(
    () => resolveInvoicePaidAtDisplay(invoiceSnapshot),
    [invoiceSnapshot]
  );

  const openDialog = useCallback((invoiceData: InvoiceListItem) => {
    setInvoice(invoiceData);
    setIsOpen(true);
  }, []);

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
    } catch {
      toast.error(t('sales.previewPaymentReceiptError'));
    } finally {
      setIsPrinting(false);
    }
  }, [invoiceSnapshot, t]);
  const handlePrintReceiptIntent = handlePrintReceipt;

  return {
    isOpen,
    invoice: invoiceSnapshot,
    subtotal,
    discount,
    total,
    paidAmount,
    treatments,
    paidAt,
    showPaidAtTime,
    isPrinting,
    isLoading: invoiceDetailPending,
    openDialog,
    closeDialog,
    handlePrintReceipt,
    handlePrintReceiptIntent
  };
}
