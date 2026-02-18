import { useState } from 'react';
import { api } from '@/api';
import type { InvoicePayment } from '@/api/invoices/types';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { PaymentHistoryRow } from '@/components/pages/_app/sales/sales-table-section/payment-history-row';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import type { PaymentRecord } from '@/hooks/pages/_app/sales/sales-table';
import { formatCurrency } from '@/utils/common/currency';
import { handleApiError } from '@/utils/common/handle-api-error';

interface InvoicePaymentsExpansionRowProps {
  payments?: InvoicePayment[];
  colSpan: number;
  invoiceId: string;
}

interface PendingRefund {
  paymentId: string;
  amount: number;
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
    amount: parseFloat(String(payment.amount)),
    paymentDate: payment.receivedAt,
    paymentMethod: payment.paymentMethod,
    receiptNumber
  };
}

export function InvoicePaymentsExpansionRow(
  props: InvoicePaymentsExpansionRowProps
) {
  const { t } = useTranslation();
  const payments = props.payments ?? [];
  const { hasPermission } = usePermissions();
  const canDeletePayment = hasPermission(PERMISSIONS.PAYMENTS_DELETE);
  const [refundingPaymentId, setRefundingPaymentId] = useState<string | null>(
    null
  );
  const [pendingRefund, setPendingRefund] = useState<PendingRefund | null>(
    null
  );

  const deletePaymentMutation = api.invoices.hooks.useDeleteInvoicePayment({
    onSuccess: () => {
      toast.success(t('sales.table.paymentHistory.refundSuccess'));
      setRefundingPaymentId(null);
      setPendingRefund(null);
    },
    onError: (error: unknown) => {
      handleApiError(error);
      setRefundingPaymentId(null);
      setPendingRefund(null);
    }
  });

  const handleRefundClick = (paymentId: string) => {
    const payment = payments.find((p) => p.id === paymentId);
    if (payment) {
      setPendingRefund({ paymentId, amount: parseFloat(String(payment.amount)) });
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
        payments={records}
        colSpan={props.colSpan}
        onRefund={canDeletePayment ? handleRefundClick : undefined}
        isRefunding={deletePaymentMutation.isPending}
        refundingPaymentId={refundingPaymentId}
      />
      <DialogWrapper
        open={pendingRefund !== null}
        onOpenChange={(open) => {
          if (!open) handleCancelRefund();
        }}
        title={t('sales.table.paymentHistory.refundDialogTitle')}
        description={t('sales.table.paymentHistory.refundDialogDescription', {
          amount: pendingRefund ? formatCurrency(pendingRefund.amount) : ''
        })}
        icon={ArrowCounterClockwiseIcon}
        isLoading={deletePaymentMutation.isPending}
        showCloseButton={!deletePaymentMutation.isPending}
        cancelLabel={t('sales.table.paymentHistory.refundDialogCancel')}
        confirmLabel={t('sales.table.paymentHistory.refundDialogConfirm')}
        confirmVariant="destructive"
        onConfirm={handleConfirmRefund}
      />
    </>
  );
}
