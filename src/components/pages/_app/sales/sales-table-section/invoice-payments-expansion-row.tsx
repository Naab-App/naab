import { useState } from 'react';
import { api } from '@/api';
import type { InvoicePayment } from '@/api/invoices/types';
import {
  ArrowCounterClockwiseIcon,
  PencilSimpleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { PaymentHistoryRow } from '@/components/pages/_app/sales/sales-table-section/payment-history-row';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  const invoiceDetailQuery = api.invoices.hooks.useGetInvoice(props.invoiceId, {
    staleTime: 0,
    refetchOnMount: 'always'
  });
  const payments = invoiceDetailQuery.data?.payments ?? props.payments ?? [];
  const hasFreshPayments = Boolean(invoiceDetailQuery.data);
  const { hasPermission } = usePermissions();
  const canDeletePayment = hasPermission(PERMISSIONS.PAYMENTS_DELETE);
  const canUpdatePayment = hasPermission(PERMISSIONS.INVOICES_UPDATE);
  const [refundingPaymentId, setRefundingPaymentId] = useState<string | null>(
    null
  );
  const [pendingRefund, setPendingRefund] = useState<PendingRefund | null>(
    null
  );
  const [pendingUpdateAmount, setPendingUpdateAmount] =
    useState<PendingUpdateAmount | null>(null);
  const [newAmount, setNewAmount] = useState('');
  const [updatingPaymentId, setUpdatingPaymentId] = useState<string | null>(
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

  const updatePaymentMutation = api.invoices.hooks.useUpdateInvoicePayment({
    onSuccess: () => {
      toast.success(t('sales.table.paymentHistory.updateAmountSuccess'));
      setUpdatingPaymentId(null);
      setPendingUpdateAmount(null);
      setNewAmount('');
    },
    onError: (error: unknown) => {
      handleApiError(error);
      setUpdatingPaymentId(null);
      setPendingUpdateAmount(null);
      setNewAmount('');
    }
  });

  const handleRefundClick = (paymentId: string) => {
    const payment = payments.find((p) => p.id === paymentId);
    if (payment) {
      setPendingRefund({
        paymentId,
        amount: parseFloat(String(payment.amount))
      });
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

  const handleUpdateAmountClick = (paymentId: string) => {
    const payment = payments.find((p) => p.id === paymentId);
    if (payment) {
      const currentAmount = parseFloat(String(payment.amount));
      setPendingUpdateAmount({ paymentId, currentAmount });
      setNewAmount(String(currentAmount));
    }
  };

  const handleConfirmUpdateAmount = () => {
    if (!pendingUpdateAmount) return;

    const parsedAmount = parseFloat(newAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return;

    setUpdatingPaymentId(pendingUpdateAmount.paymentId);
    updatePaymentMutation.mutate({
      invoiceId: props.invoiceId,
      paymentId: pendingUpdateAmount.paymentId,
      body: { amount: parsedAmount }
    });
  };

  const handleCancelUpdateAmount = () => {
    setPendingUpdateAmount(null);
    setNewAmount('');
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

  return (
    <>
      <PaymentHistoryRow
        payments={records}
        colSpan={props.colSpan}
        onRefund={
          canDeletePayment && hasFreshPayments ? handleRefundClick : undefined
        }
        onUpdateAmount={
          canUpdatePayment && hasFreshPayments
            ? handleUpdateAmountClick
            : undefined
        }
        isRefunding={
          deletePaymentMutation.isPending || invoiceDetailQuery.isFetching
        }
        refundingPaymentId={refundingPaymentId}
        isUpdating={
          updatePaymentMutation.isPending || invoiceDetailQuery.isFetching
        }
        updatingPaymentId={updatingPaymentId}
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
      <DialogWrapper
        open={pendingUpdateAmount !== null}
        onOpenChange={(open) => {
          if (!open) handleCancelUpdateAmount();
        }}
        title={t('sales.table.paymentHistory.updateAmountDialogTitle')}
        description={t(
          'sales.table.paymentHistory.updateAmountDialogDescription',
          {
            amount: pendingUpdateAmount
              ? formatCurrency(pendingUpdateAmount.currentAmount)
              : ''
          }
        )}
        icon={PencilSimpleIcon}
        isLoading={updatePaymentMutation.isPending}
        showCloseButton={!updatePaymentMutation.isPending}
        cancelLabel={t('sales.table.paymentHistory.updateAmountDialogCancel')}
        confirmLabel={t('sales.table.paymentHistory.updateAmountDialogConfirm')}
        confirmVariant="primary"
        confirmDisabled={!isUpdateAmountValid()}
        onConfirm={handleConfirmUpdateAmount}
      >
        <div className="grid gap-2 px-6">
          <Label htmlFor="update-payment-amount">
            {t('sales.table.paymentHistory.updateAmountLabel')}
          </Label>
          <Input
            id="update-payment-amount"
            type="number"
            min={0}
            step="0.01"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            autoFocus
            dir="ltr"
          />
        </div>
      </DialogWrapper>
    </>
  );
}
