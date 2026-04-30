import { useCallback, useEffect, useState } from 'react';
import {
  type InvoiceListItem,
  type InvoicePersonSummary,
  hooks as invoiceHooks
} from '@/lib/convex/data/invoices';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { getAppErrorMessage } from '@/lib/errors';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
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

type InvoiceParty =
  | InvoicePersonSummary
  | NonNullable<InvoiceListItem['patient']>;

export function usePaymentDetailsDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [invoice, setInvoice] = useState<InvoiceListItem | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [optimisticInvoiceId, setOptimisticInvoiceId] = useState<string | null>(
    null
  );
  const [optimisticBillingPatientId, setOptimisticBillingPatientId] = useState<
    string | null
  >(null);

  const queryClient = useQueryClient();
  const updateInvoiceBillingPatient =
    invoiceHooks.useUpdateInvoiceBillingPatient();
  const invoiceDetailPending = false;

  const invoiceSnapshot = invoice;
  const invoicePatient: InvoiceParty | null = invoiceSnapshot?.patient ?? null;
  const familyHeadPatient: InvoiceParty | null =
    invoiceSnapshot?.familyHeadPatient ?? null;
  const fetchedBillingPatient: InvoiceParty | null =
    invoiceSnapshot?.billingPatient ?? invoicePatient;
  const optimisticBillingPatient =
    invoiceSnapshot?.id === optimisticInvoiceId
      ? ([invoicePatient, familyHeadPatient].find(
          (patient) => patient?.id === optimisticBillingPatientId
        ) ?? fetchedBillingPatient)
      : fetchedBillingPatient;
  const canToggleBillingPatient = !!(
    invoiceSnapshot?.id &&
    invoicePatient?.id &&
    familyHeadPatient?.id &&
    familyHeadPatient.id !== invoicePatient.id
  );
  const isBillingToFamilyHead = !!(
    canToggleBillingPatient &&
    optimisticBillingPatient?.id === familyHeadPatient?.id
  );

  const subtotal = invoiceSnapshot
    ? parseNumeric(invoiceSnapshot.totalAmount)
    : 0;
  const discount = 0;
  const total = Math.max(0, subtotal - discount);
  const paidAmount = invoiceSnapshot
    ? parseNumeric(invoiceSnapshot.paidAmount)
    : 0;

  const payments = invoiceSnapshot?.payments?.filter(isPrintablePayment) ?? [];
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

  useEffect(() => {
    setOptimisticInvoiceId(null);
    setOptimisticBillingPatientId(null);
  }, [invoice?.id]);

  useEffect(() => {
    if (
      !invoiceSnapshot ||
      invoiceSnapshot.id !== optimisticInvoiceId ||
      !optimisticBillingPatientId
    ) {
      return;
    }

    if (fetchedBillingPatient?.id === optimisticBillingPatientId) {
      setOptimisticInvoiceId(null);
      setOptimisticBillingPatientId(null);
    }
  }, [
    fetchedBillingPatient?.id,
    invoiceSnapshot,
    optimisticBillingPatientId,
    optimisticInvoiceId
  ]);

  const openDialog = useCallback((invoiceData: InvoiceListItem) => {
    setInvoice(invoiceData);
    setIsOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleToggleBillingPatient = useCallback(async () => {
    if (
      !invoiceSnapshot ||
      !invoicePatient ||
      !familyHeadPatient ||
      !canToggleBillingPatient ||
      updateInvoiceBillingPatient.isPending
    ) {
      return;
    }

    const nextBillingPatient = isBillingToFamilyHead
      ? invoicePatient
      : familyHeadPatient;

    setOptimisticInvoiceId(invoiceSnapshot.id);
    setOptimisticBillingPatientId(nextBillingPatient.id);

    try {
      const updatedInvoice = await updateInvoiceBillingPatient.mutateAsync({
        invoiceId: invoiceSnapshot.id,
        body: {
          billingPatientId: isBillingToFamilyHead ? invoicePatient.id : null
        }
      });
      queryClient.setQueryData(
        invoiceQueries.detail(invoiceSnapshot.id).queryKey,
        updatedInvoice
      );
      setInvoice(updatedInvoice as InvoiceListItem);
      setOptimisticInvoiceId(null);
      setOptimisticBillingPatientId(null);
    } catch (error) {
      setOptimisticInvoiceId(null);
      setOptimisticBillingPatientId(null);
      toast.error(getAppErrorMessage(error));
    }
  }, [
    canToggleBillingPatient,
    familyHeadPatient,
    invoicePatient,
    invoiceSnapshot,
    isBillingToFamilyHead,
    queryClient,
    updateInvoiceBillingPatient
  ]);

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
    invoicePatient,
    billingPatient: optimisticBillingPatient,
    familyHeadPatient,
    billToName: optimisticBillingPatient?.fullName ?? '-',
    canToggleBillingPatient,
    isBillingToFamilyHead,
    subtotal,
    discount,
    total,
    paidAmount,
    paidAt,
    isPrinting,
    isLoading: invoiceDetailPending,
    isUpdatingBillingPatient: updateInvoiceBillingPatient.isPending,
    openDialog,
    closeDialog,
    handleToggleBillingPatient,
    handlePrintReceipt
  };
}
