import type {
  InvoiceListItem,
  InvoicePayment
} from '@/lib/convex/data/invoices';
import {
  ArrowCounterClockwiseIcon,
  PencilSimpleIcon
} from '@phosphor-icons/react';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { PaymentHistoryRow } from '@/components/pages/_app/sales/sales-table-section/payment-history-row';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useInvoicePaymentsExpansionRow } from '@/hooks/pages/_app/sales/invoice-payments-expansion-row';
import { formatCurrency } from '@/utils/common/currency';

interface InvoicePaymentsExpansionRowProps {
  payments?: InvoicePayment[];
  colSpan: number;
  invoice?: InvoiceListItem;
  highlightedPaymentId?: string;
  onPaymentHighlightHandled?: () => void;
}

export function InvoicePaymentsExpansionRow(
  props: InvoicePaymentsExpansionRowProps
) {
  const expansionRow = useInvoicePaymentsExpansionRow({
    payments: props.payments,
    invoice: props.invoice
  });

  return (
    <>
      <PaymentHistoryRow
        payments={expansionRow.records}
        isLoading={expansionRow.isLoading}
        colSpan={props.colSpan}
        highlightedPaymentId={props.highlightedPaymentId}
        onPreviewReceipt={expansionRow.handlePreviewReceipt}
        onPreviewReceiptIntent={expansionRow.handlePreviewReceiptIntent}
        onHighlightHandled={props.onPaymentHighlightHandled}
        onRefund={
          expansionRow.canDeletePayment && expansionRow.hasFreshPayments
            ? expansionRow.handleRefundClick
            : undefined
        }
        onUpdateAmount={
          expansionRow.canUpdatePayment && expansionRow.hasFreshPayments
            ? expansionRow.handleUpdateAmountClick
            : undefined
        }
      />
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
      <DialogWrapper
        open={expansionRow.updateDialogOpen}
        onOpenChange={expansionRow.handleUpdateDialogOpenChange}
        title={expansionRow.t(
          'sales.table.paymentHistory.updateAmountDialogTitle'
        )}
        icon={PencilSimpleIcon}
        cancelLabel={expansionRow.t(
          'sales.table.paymentHistory.updateAmountDialogCancel'
        )}
        confirmLabel={expansionRow.t(
          'sales.table.paymentHistory.updateAmountDialogConfirm'
        )}
        confirmVariant="primary"
        confirmDisabled={!expansionRow.isUpdateAmountValid()}
        onConfirm={expansionRow.handleConfirmUpdateAmount}
      >
        <div className="flex flex-col gap-1.5 px-6 text-start">
          <Label htmlFor="update-payment-amount">
            {expansionRow.t('sales.table.paymentHistory.updateAmountLabel')}
          </Label>
          <Input
            id="update-payment-amount"
            type="number"
            min={0}
            step="0.01"
            value={expansionRow.newAmount}
            onChange={(event) =>
              expansionRow.handleNewAmountChange(event.target.value)
            }
            data-invalid={expansionRow.updateAmountError !== null || undefined}
            autoFocus
          />
          {expansionRow.updateAmountError !== null ? (
            <p className="text-sm text-error">
              {expansionRow.updateAmountError}
            </p>
          ) : null}
        </div>
      </DialogWrapper>
    </>
  );
}
