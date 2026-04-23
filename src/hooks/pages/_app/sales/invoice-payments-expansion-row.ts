import { useCallback, useState } from 'react';
import type { InvoiceListItem, InvoicePayment } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { previewPaymentReceipt } from '@/lib/pages/_app/sales/preview-payment';
import type { PaymentRecord } from '@/hooks/pages/_app/sales/sales-table';
import { parseNumeric } from '@/utils/common/currency';
import { handleApiError } from '@/utils/common/handle-api-error';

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
  const authedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    authedQuerySkip ? 'skip' : {}
  );
  const invoiceDetail = useQuery(
    convexApi.invoices.getDetailed,
    authedQuerySkip || !activeClinic?.id || !props.invoiceId
      ? 'skip'
      : { clinicId: activeClinic.id, invoiceId: props.invoiceId }
  );
  const payments = invoiceDetail?.payments ?? props.payments ?? [];
  const hasFreshPayments = Boolean(invoiceDetail);

  const removePayment = useMutation(convexApi.payments.remove);
  const updatePaymentAmount = useMutation(convexApi.payments.update);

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
    const clinicId = activeClinic?.id;
    if (!clinicId) {
      return;
    }

    void removePayment({
      clinicId,
      paymentId: pendingRefund.paymentId
    })
      .then(() => {
        toast.success(t('sales.table.paymentHistory.refundSuccess'));
        setRefundDialogOpen(false);
      })
      .catch((error: unknown) => {
        handleApiError(error);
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
    const clinicId = activeClinic?.id;
    if (!clinicId) {
      return;
    }

    const parsedAmount = parseFloat(newAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return;

    void updatePaymentAmount({
      clinicId,
      paymentId: pendingUpdateAmount.paymentId,
      amount: parsedAmount
    })
      .then(() => {
        toast.success(t('sales.table.paymentHistory.updateAmountSuccess'));
        setUpdateDialogOpen(false);
      })
      .catch((error: unknown) => {
        handleApiError(error);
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
