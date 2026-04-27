import { useCallback, useState } from 'react';
import {
  hooks as invoiceHooks,
  type InvoiceListItem,
  type InvoicePayment
} from '@/lib/convex/data/invoices';
import { handleAppError } from '@/lib/errors';
import { previewPaymentReceipt } from '@/utils/pages/_app/sales/preview-payment';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { PaymentRecord } from '@/hooks/pages/_app/sales/sales-table';
import { parseNumeric } from '@/utils/common/currency';

interface InvoicePaymentsExpansionRowPropsHook {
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

export function useInvoicePaymentsExpansionRow(
  props: InvoicePaymentsExpansionRowPropsHook
) {
  const { t } = useTranslation();
  const invoiceDetailQuery = invoiceHooks.useGetInvoice(props.invoiceId, {
    enabled: !!props.invoiceId
  });
  const invoiceDetail = invoiceDetailQuery.data;
  const payments = invoiceDetail?.payments ?? props.payments ?? [];
  const hasFreshPayments = !!invoiceDetail;

  const deletePayment = invoiceHooks.useDeleteInvoicePayment();
  const updatePaymentAmount = invoiceHooks.useUpdateInvoicePayment();

  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [pendingRefund, setPendingRefund] = useState<PendingRefund | null>(
    null
  );
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [pendingUpdateAmount, setPendingUpdateAmount] =
    useState<PendingUpdateAmount | null>(null);
  const [newAmount, setNewAmount] = useState('');

  const handleRefundClick = (paymentId: string) => {
    const payment = payments.find((p: InvoicePayment) => p.id === paymentId);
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

    void deletePayment
      .mutateAsync(pendingRefund.paymentId)
      .then(() => {
        toast.success(t('sales.table.paymentHistory.refundSuccess'));
        setRefundDialogOpen(false);
      })
      .catch((error: unknown) => {
        handleAppError(error);
      });
  };

  const handleUpdateAmountClick = (paymentId: string) => {
    const payment = payments.find((p: InvoicePayment) => p.id === paymentId);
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

    void updatePaymentAmount
      .mutateAsync({
        paymentId: pendingUpdateAmount.paymentId,
        body: { amount: parsedAmount }
      })
      .then(() => {
        toast.success(t('sales.table.paymentHistory.updateAmountSuccess'));
        setUpdateDialogOpen(false);
      })
      .catch((error: unknown) => {
        handleAppError(error);
      });
  };

  const isUpdateAmountValid = () => {
    const parsedAmount = parseFloat(newAmount);

    return !isNaN(parsedAmount) && parsedAmount > 0;
  };

  const records = payments
    .slice()
    .sort(
      (a: InvoicePayment, b: InvoicePayment) =>
        new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
    )
    .map(mapInvoicePaymentToRecord);

  const handleUpdateDialogOpenChange = (open: boolean) => {
    setUpdateDialogOpen(open);
    if (!open) setNewAmount('');
  };

  const handlePreviewReceipt = useCallback(
    async (paymentId: string) => {
      if (!props.invoice) return;

      const payment = payments.find((p: InvoicePayment) => p.id === paymentId);
      if (payment?.isReadOnly) {
        return;
      }
      try {
        await previewPaymentReceipt({
          invoice: props.invoice,
          paymentHint: payment ? { paymentId: payment.id } : { paymentId }
        });
      } catch (error) {
        console.error('Failed to preview payment receipt:', error);
      }
    },
    [props.invoice, payments]
  );

  return {
    t,
    records,
    hasFreshPayments,
    canDeletePayment: true,
    canUpdatePayment: true,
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
