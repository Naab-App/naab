import { useState } from 'react';

import { api } from '@/api';
import type { InvoicePayment } from '@/api/invoices/types';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { PaymentHistoryRow } from './payment-history-row';
import { DialogWrapper } from '@/components/common/dialog-wrapper';
import { PERMISSIONS } from '@/constants/core/route-permissions';
import { usePermissions } from '@/hooks/common';
import type { PaymentRecord } from '@/hooks/pages/_app/sales/sales-table';
import { formatCurrency, handleApiError } from '@/utils/common';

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
  // Use paymentNumber for display, with fallback to reference or id for backwards compatibility
  const paymentWithNumber = payment as InvoicePayment & {
    paymentNumber?: number;
  };
  const receiptNumber = paymentWithNumber.paymentNumber
    ? `PAYMENT-${paymentWithNumber.paymentNumber}`
    : (payment.reference ?? payment.id);

  return {
    id: payment.id,
    amount: payment.amount,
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
        title={t('sales.table.paymentHistory.refundDialogTitle' as never)}
        description={t(
          'sales.table.paymentHistory.refundDialogDescription' as never,
          {
            amount: pendingRefund ? formatCurrency(pendingRefund.amount) : ''
          }
        )}
        icon={ArrowCounterClockwiseIcon}
        isLoading={deletePaymentMutation.isPending}
        showCloseButton={!deletePaymentMutation.isPending}
        cancelLabel={t(
          'sales.table.paymentHistory.refundDialogCancel' as never
        )}
        confirmLabel={t(
          'sales.table.paymentHistory.refundDialogConfirm' as never
        )}
        confirmVariant="destructive"
        onConfirm={handleConfirmRefund}
      >
        {null}
      </DialogWrapper>
    </>
  );
}
