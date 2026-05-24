import { useCallback, useMemo, useRef, useState } from 'react';
import {
  type InvoiceListItem,
  type InvoiceResponse,
  hooks as invoiceHooks
} from '@/lib/convex/data/invoices';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { getErrorMessage } from '@/lib/errors';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  type InvoiceTreatment,
  normalizeInvoiceTreatmentQuantity
} from '@/hooks/pages/_app/sales/payment-dialog';
import { parseNumeric } from '@/utils/common/currency';
import { previewPaymentReceipt } from '@/utils/pages/sales';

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
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [invoice, setInvoice] = useState<InvoiceResponse | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const openRequestRef = useRef(0);

  const invoiceDetailQuery = invoiceHooks.useGetInvoice(invoice?.id ?? '', {
    enabled: isOpen && !!invoice?.id
  });

  const invoiceSnapshot = invoiceDetailQuery.data ?? invoice;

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
      toothNumbers?: number[];
      scope?: InvoiceTreatment['scope'];
      effectivePrice: number | string | null | undefined;
      quantity?: number | string | null;
      placements?: InvoiceTreatment['placements'];
    }

    const invoiceRecord = invoiceSnapshot as Record<string, unknown> | null;
    const passedTreatments = (invoiceRecord?.treatments ??
      []) as RawTreatment[];

    return passedTreatments.map((t) => ({
      id: t.id,
      treatmentName: t.treatmentName,
      toothNumber: t.toothNumber,
      toothNumbers: t.toothNumbers ?? [t.toothNumber],
      scope: t.scope ?? 'tooth',
      effectivePrice: parseNumeric(t.effectivePrice),
      quantity: normalizeInvoiceTreatmentQuantity(t.quantity),
      placements: t.placements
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

  const openDialog = useCallback(
    async (invoiceData: InvoiceListItem) => {
      const requestId = ++openRequestRef.current;
      setIsOpening(true);
      setIsOpen(false);

      try {
        const detailed = await queryClient.fetchQuery(
          invoiceQueries.detail(invoiceData.id)
        );

        if (requestId !== openRequestRef.current) {
          return;
        }

        setInvoice(detailed);
        setIsOpen(true);
      } catch (error) {
        if (requestId !== openRequestRef.current) {
          return;
        }

        toast.error(getErrorMessage(error));
        setInvoice(null);
        setIsOpen(false);
      } finally {
        if (requestId === openRequestRef.current) {
          setIsOpening(false);
        }
      }
    },
    [queryClient]
  );

  const closeDialog = useCallback(() => {
    openRequestRef.current += 1;
    setIsOpen(false);
    setIsOpening(false);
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
    isOpening,
    invoice: invoiceSnapshot,
    subtotal,
    discount,
    total,
    paidAmount,
    treatments,
    paidAt,
    showPaidAtTime,
    isPrinting,
    openDialog,
    closeDialog,
    handlePrintReceipt,
    handlePrintReceiptIntent
  };
}
