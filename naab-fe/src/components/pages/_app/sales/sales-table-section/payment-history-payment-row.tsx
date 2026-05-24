import {
  ArrowCounterClockwiseIcon,
  EyeIcon,
  PencilSimpleIcon
} from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { IconButton } from '@/components/ui/icon-button';
import { TableCell, TableRow } from '@/components/ui/table';
import type { PaymentRecord } from '@/@types/pages/_app/sales/payment-record';
import type { PaymentHistoryRowState } from '@/@types/pages/_app/sales/payment-history-row';
import type { usePaymentHistoryRow } from '@/hooks/pages/_app/sales/payment-history-row';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';
import { formatDateTime } from '@/utils/common/date-format';

interface PaymentHistoryPaymentRowProps {
  payment: PaymentRecord;
  paymentHistoryRow: ReturnType<typeof usePaymentHistoryRow>;
  rowState: PaymentHistoryRowState;
  fillerColSpan: number;
  onPreviewReceipt?: (paymentId: string) => void;
  onUpdateAmount?: (paymentId: string) => void;
  onRefund?: (paymentId: string) => void;
}

export function PaymentHistoryPaymentRow(props: PaymentHistoryPaymentRowProps) {
  const payment = props.payment;

  return (
    <TableRow
      ref={props.paymentHistoryRow.registerPaymentRowRef(payment.id)}
      className={cn(
        'border-b border-border-default/40 bg-background-surface/10 hover:bg-background-surface/20',
        props.rowState.isHighlighted &&
          'bg-primary/10 hover:bg-primary/10 [&>td]:bg-primary/10 [&:hover>td]:bg-primary/10',
        props.rowState.isHighlighted &&
          props.paymentHistoryRow.shouldSuppressHighlightedPaymentTransition &&
          '[&>td]:!transition-none'
      )}
    >
      <TableCell className="text-[15px] py-3 text-text-secondary font-mono">
        <TruncateText className="text-inherit">
          {payment.receiptNumber}
        </TruncateText>
      </TableCell>
      <TableCell className="text-[15px] py-3 text-text-primary">
        <TruncateText className="text-inherit">
          {formatDateTime(
            props.paymentHistoryRow.i18n.language,
            payment.paymentDate
          )}
        </TruncateText>
      </TableCell>
      <TableCell className="text-[15px] py-3 text-text-primary max-w-48 min-w-0 overflow-hidden">
        <TruncateText className="w-auto min-w-0 max-w-48">
          {payment.paidByPatientName}
        </TruncateText>
      </TableCell>
      <TableCell className="text-[15px] py-3 text-text-primary font-medium">
        <TruncateText className="text-inherit">
          {formatCurrency(payment.amount)}
        </TruncateText>
      </TableCell>
      <TableCell className="text-[15px] py-3">
        <span
          className={cn(
            'inline-flex min-w-0 max-w-full items-center overflow-hidden rounded-md px-2 py-0.5 text-xs font-medium',
            payment.isReadOnly
              ? 'bg-success/10 text-success'
              : 'bg-secondary/50 text-secondary-foreground'
          )}
        >
          <TruncateText className="text-inherit">
            {props.paymentHistoryRow.getPaymentMethodLabel(payment.paymentMethod)}
          </TruncateText>
        </span>
      </TableCell>
      {props.paymentHistoryRow.hasActions && (
        <TableCell className="text-[15px] py-3">
          <div className="flex items-center gap-1.5">
            {props.rowState.canPreviewReceipt && (
              <IconButton
                variant="ghost"
                size="equal"
                className="size-7 p-0 text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50"
                onClick={(e) => {
                  e.stopPropagation();
                  props.onPreviewReceipt?.(payment.id);
                }}
                icon={EyeIcon}
                iconProps={{ className: 'size-4' }}
                tooltip={props.paymentHistoryRow.t(
                  'sales.table.paymentHistory.previewReceiptTooltip'
                )}
              />
            )}
            {props.rowState.canUpdateAmount && (
              <IconButton
                variant="ghost"
                size="equal"
                className="size-7 p-0 text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50"
                onClick={(e) => {
                  e.stopPropagation();
                  props.onUpdateAmount?.(payment.id);
                }}
                icon={PencilSimpleIcon}
                iconProps={{ className: 'size-4' }}
                tooltip={props.paymentHistoryRow.t(
                  'sales.table.paymentHistory.updateAmountTooltip'
                )}
              />
            )}
            {props.rowState.canRefund && (
              <IconButton
                variant="ghost"
                size="equal"
                className="size-7 p-0 text-text-secondary hover:text-destructive hover:bg-destructive/10 active:bg-destructive/15"
                onClick={(e) => {
                  e.stopPropagation();
                  props.onRefund?.(payment.id);
                }}
                icon={ArrowCounterClockwiseIcon}
                iconProps={{ className: 'size-4' }}
                tooltip={props.paymentHistoryRow.t(
                  'sales.table.paymentHistory.refundTooltip'
                )}
              />
            )}
          </div>
        </TableCell>
      )}
      <TableCell
        className="text-[15px] py-3"
        colSpan={props.fillerColSpan}
      />
    </TableRow>
  );
}
