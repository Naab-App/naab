import { useCallback, useState } from 'react';
import { api } from '@/api';
import type { InvoiceListItem, InvoicePayment } from '@/api/invoices/types';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { previewPaymentReceipt } from '@/components/pages/_app/sales/preview-payment';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import type { PaymentRecord } from '@/hooks/pages/_app/sales/sales-table';
import { parseNumeric } from '@/utils/common/currency';
import { handleApiError } from '@/utils/common/handle-api-error';

interface UseInvoicePaymentsExpansionRowOptions {
  payments?: InvoicePayment[];
  invoiceId: string;
  invoice?: InvoiceListItem;
}

interface PendingRefund {
  paymentId: string;
  amount: number;
}

interface PendingUpdateAmount {
  paymentId: string;
  currentAmount: number;
}

function mapInvoicePaymentToRecord(payment: InvoicePayment): PaymentRecord {
  const paymentWithNumber = payment as InvoicePayment & {
    paymentNumber?: number;
  };
  const receiptNumber = paymentWithNumber.paymentNumber
    ? `PAYMENT-${paymentWithNumber.paymentNumber}`
    : (payment.reference ?? payment.id);

  return {
    id: payment.id,
    amount: parseNumeric(payment.amount),
    paymentDate: payment.receivedAt,
    paymentMethod: payment.paymentMethod,
    receiptNumber,
    isReadOnly: payment.isReadOnly ?? payment.sourceType === 'patient_balance'
  };
}

export type InvoicePaymentsExpansionRowHook = ReturnType<
  typeof useInvoicePaymentsExpansionRow
>;

export function useInvoicePaymentsExpansionRow(
  options: UseInvoicePaymentsExpansionRowOptions
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const invoiceDetailQuery = api.invoices.hooks.useGetInvoice(
    options.invoiceId,
    {
      staleTime: 0,
      refetchOnMount: 'always'
    }
  );
  const payments = invoiceDetailQuery.data?.payments ?? options.payments ?? [];
  const hasFreshPayments = Boolean(invoiceDetailQuery.data);
  const { hasPermission } = usePermissions();
  const canDeletePayment = hasPermission(PERMISSIONS.PAYMENTS_DELETE);
  const canUpdatePayment = hasPermission(PERMISSIONS.INVOICES_UPDATE);

  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [pendingRefund, setPendingRefund] = useState<PendingRefund | null>(
    null
  );
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [pendingUpdateAmount, setPendingUpdateAmount] =
    useState<PendingUpdateAmount | null>(null);
  const [newAmount, setNewAmount] = useState('');

  const deletePaymentMutation = api.invoices.hooks.useDeleteInvoicePayment({
    onError: (error: unknown) => {
      handleApiError(error);
    }
  });

  const updatePaymentMutation = api.invoices.hooks.useUpdateInvoicePayment({
    onError: (error: unknown) => {
      handleApiError(error);
    }
  });

  const handleRefundClick = (paymentId: string) => {
    const payment = payments.find((p) => p.id === paymentId);
    if (payment && !payment.isReadOnly) {
      setPendingRefund({
        paymentId,
        amount: parseNumeric(payment.amount)
      });
      setRefundDialogOpen(true);
    }
  };

  const handleConfirmRefund = () => {
    if (!pendingRefund) return;

    deletePaymentMutation.mutate({
      invoiceId: options.invoiceId,
      paymentId: pendingRefund.paymentId
    });
    toast.success(t('sales.table.paymentHistory.refundSuccess'));
    setRefundDialogOpen(false);
  };

  const handleUpdateAmountClick = (paymentId: string) => {
    const payment = payments.find((p) => p.id === paymentId);
    if (payment && !payment.isReadOnly) {
      const currentAmount = parseNumeric(payment.amount);
      setPendingUpdateAmount({ paymentId, currentAmount });
      setNewAmount(String(currentAmount));
      setUpdateDialogOpen(true);
    }
  };

  const handleConfirmUpdateAmount = () => {
    if (!pendingUpdateAmount) return;

    const parsedAmount = parseFloat(newAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return;

    updatePaymentMutation.mutate({
      invoiceId: options.invoiceId,
      paymentId: pendingUpdateAmount.paymentId,
      body: { amount: parsedAmount }
    });
    toast.success(t('sales.table.paymentHistory.updateAmountSuccess'));
    setUpdateDialogOpen(false);
  };

  const isUpdateAmountValid = () => {
    const parsedAmount = parseFloat(newAmount);

    return !isNaN(parsedAmount) && parsedAmount > 0;
  };

  const records = payments
    .slice()
    .sort(
      (a, b) =>
        new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
    )
    .map(mapInvoicePaymentToRecord);

  const handleUpdateDialogOpenChange = (open: boolean) => {
    setUpdateDialogOpen(open);
    if (!open) setNewAmount('');
  };

  const handlePreviewReceipt = useCallback(
    async (paymentId: string) => {
      if (!options.invoice) return;

      const payment = payments.find((p) => p.id === paymentId);
      if (payment?.isReadOnly) {
        return;
      }
      try {
        await previewPaymentReceipt({
          invoice: options.invoice,
          queryClient,
          paymentHint: payment ? { paymentId: payment.id } : { paymentId }
        });
      } catch (error) {
        console.error('Failed to preview payment receipt:', error);
      }
    },
    [options.invoice, payments, queryClient]
  );

  return {
    t,
    records,
    hasFreshPayments,
    canDeletePayment,
    canUpdatePayment,
    refundDialogOpen,
    setRefundDialogOpen,
    pendingRefund,
    updateDialogOpen,
    handleUpdateDialogOpenChange,
    newAmount,
    setNewAmount,
    handleRefundClick,
    handleConfirmRefund,
    handleUpdateAmountClick,
    handleConfirmUpdateAmount,
    isUpdateAmountValid,
    handlePreviewReceipt
  };
}
