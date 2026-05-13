import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  hooks as invoiceHooks,
  type InvoiceListItem
} from '@/lib/convex/data/invoices';
import {
  type InvoiceTreatment,
  normalizeInvoiceTreatmentQuantity
} from '@/hooks/pages/_app/sales/payment-dialog';
import { parseNumeric } from '@/utils/common/currency';
import {
  previewPaymentReceipt,
  warmPaymentReceiptPreview
} from '@/utils/pages/sales';

function getPaymentMinuteKey(receivedAt: string) {
  const date = new Date(receivedAt);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return [
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes()
  ].join(':');
}

function shouldShowPaymentTime(payments: Array<{ receivedAt: string }>) {
  if (payments.length === 0) {
    return false;
  }

  if (payments.length === 1) {
    return true;
  }

  const firstPaymentMinuteKey = getPaymentMinuteKey(payments[0].receivedAt);
  if (!firstPaymentMinuteKey) {
    return false;
  }

  return payments.every(
    (payment) =>
      getPaymentMinuteKey(payment.receivedAt) === firstPaymentMinuteKey
  );
}

export type UsePaymentDetailsDialogHook = ReturnType<
  typeof usePaymentDetailsDialog
>;

export function usePaymentDetailsDialog() {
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

  const treatments: InvoiceTreatment[] = useMemo(() => {
    interface RawTreatment {
      id: string;
      treatmentName: string;
      toothNumber: number;
      effectivePrice: number | string | null | undefined;
      quantity?: number | string | null;
    }

    const invoiceRecord = invoiceSnapshot as Record<string, unknown> | null;
    const passedTreatments = (invoiceRecord?.treatments ??
      []) as RawTreatment[];

    return passedTreatments.map((t) => ({
      id: t.id,
      treatmentName: t.treatmentName,
      toothNumber: t.toothNumber,
      effectivePrice: parseNumeric(t.effectivePrice),
      quantity: normalizeInvoiceTreatmentQuantity(t.quantity)
    }));
  }, [invoiceSnapshot]);

  const payments = invoiceSnapshot?.payments ?? [];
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
  const showPaidAtTime = shouldShowPaymentTime(payments);

  const handlePrintReceiptIntent = useCallback(() => {
    if (!invoiceSnapshot) {
      return;
    }

    warmPaymentReceiptPreview({
      invoice: invoiceSnapshot
    });
  }, [invoiceSnapshot]);

  useEffect(() => {
    if (isOpen) {
      handlePrintReceiptIntent();
    }
  }, [handlePrintReceiptIntent, isOpen]);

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
