import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react';

import { api } from '@/api';
import type { InvoicePayment } from '@/api/invoices/types';
import { DialogWrapper } from '@/components/common/dialog-wrapper';
import type { PaymentRecord } from '@/hooks/pages/_app/sales/sales-table';
import { handleApiError } from '@/utils/common/handle-api-error';

import { PaymentHistoryRow } from './payment-history-row';

interface InvoicePaymentsExpansionRowProps {
  payments?: InvoicePayment[];
  colSpan: number;
  invoiceId: string;
}

interface InvoicePaymentsExpansionRowComponentProps {
  props: InvoicePaymentsExpansionRowProps;
}

interface PendingRefund {
  paymentId: string;
  amount: number;
}

function formatCurrency(amount: number): string {
  return '₪' + amount.toLocaleString('en-US', { minimumFractionDigits: 2 });
}

function mapInvoicePaymentToRecord(payment: InvoicePayment): PaymentRecord {
  // Use paymentNumber for display, with fallback to reference or id for backwards compatibility
  const paymentWithNumber = payment as InvoicePayment & { paymentNumber?: number };
  const receiptNumber = paymentWithNumber.paymentNumber
    ? `PAYMENT-${paymentWithNumber.paymentNumber}`
    : payment.reference ?? payment.id;

  return {
    id: payment.id,
    amount: payment.amount,
    paymentDate: payment.receivedAt,
    paymentMethod: payment.paymentMethod,
    receiptNumber
  };
}

export function InvoicePaymentsExpansionRow(
  componentProps: InvoicePaymentsExpansionRowComponentProps
) {
  const { t } = useTranslation();
  const props = componentProps.props;
  const payments = props.payments ?? [];
  const [refundingPaymentId, setRefundingPaymentId] = useState<string | null>(null);
  const [pendingRefund, setPendingRefund] = useState<PendingRefund | null>(null);

  const deletePaymentMutation = api.invoices.useDeleteInvoicePayment({
    onSuccess: () => {
      toast.success(t('sales.table.paymentHistory.refundSuccess' as never));
      setRefundingPaymentId(null);
      setPendingRefund(null);
    },
    onError: (error) => {
      handleApiError(error);
      setRefundingPaymentId(null);
      setPendingRefund(null);
    }
  });

  const handleRefundClick = (paymentId: string) => {
    const payment = payments.find((p) => p.id === paymentId);
    if (payment) {
      setPendingRefund({ paymentId, amount: payment.amount });
    }
  };

  const handleConfirmRefund = () => {
    if (!pendingRefund) return;

    setRefundingPaymentId(pendingRefund.paymentId);
    deletePaymentMutation.mutate({
      invoiceId: props.invoiceId,
      paymentId: pendingRefund.paymentId
    });
  };

  const handleCancelRefund = () => {
    setPendingRefund(null);
  };

  const records = payments
    .slice()
    .sort(
      (a, b) =>
        new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
    )
    .map(mapInvoicePaymentToRecord);

  return (
    <>
      <PaymentHistoryRow
        props={{
          payments: records,
          colSpan: props.colSpan,
          onRefund: handleRefundClick,
          isRefunding: deletePaymentMutation.isPending,
          refundingPaymentId
        }}
      />
      <DialogWrapper
        open={pendingRefund !== null}
        onOpenChange={(open) => {
          if (!open) handleCancelRefund();
        }}
        title={t('sales.table.paymentHistory.refundDialogTitle' as never)}
        description={t('sales.table.paymentHistory.refundDialogDescription' as never, {
          amount: pendingRefund ? formatCurrency(pendingRefund.amount) : ''
        })}
        icon={ArrowCounterClockwiseIcon}
        isLoading={deletePaymentMutation.isPending}
        showCloseButton={!deletePaymentMutation.isPending}
        cancelLabel={t('sales.table.paymentHistory.refundDialogCancel' as never)}
        confirmLabel={t('sales.table.paymentHistory.refundDialogConfirm' as never)}
        confirmVariant="destructive"
        onConfirm={handleConfirmRefund}
      >
        {null}
      </DialogWrapper>
    </>
  );
}
