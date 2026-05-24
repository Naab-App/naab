import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import type { InvoicePaymentsExpansionRowHook } from '@/hooks/pages/_app/sales/invoice-payments-expansion-row';
import { formatCurrency } from '@/utils/common/currency';

interface InvoicePaymentRefundDialogProps {
  expansionRow: InvoicePaymentsExpansionRowHook;
}

export function InvoicePaymentRefundDialog(props: InvoicePaymentRefundDialogProps) {
  const expansionRow = props.expansionRow;

  return (
    <DialogWrapper
      open={expansionRow.refundDialogOpen}
      onOpenChange={expansionRow.setRefundDialogOpen}
      title={expansionRow.t('sales.table.paymentHistory.refundDialogTitle')}
      description={expansionRow.t(
        'sales.table.paymentHistory.refundDialogDescription',
        {
          amount: expansionRow.pendingRefund
            ? formatCurrency(expansionRow.pendingRefund.amount)
            : ''
        }
      )}
      icon={ArrowCounterClockwiseIcon}
      cancelLabel={expansionRow.t(
        'sales.table.paymentHistory.refundDialogCancel'
      )}
      confirmLabel={expansionRow.t(
        'sales.table.paymentHistory.refundDialogConfirm'
      )}
      confirmVariant="destructive"
      onConfirm={expansionRow.handleConfirmRefund}
    />
  );
}
