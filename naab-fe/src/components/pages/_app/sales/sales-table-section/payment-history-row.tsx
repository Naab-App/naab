import { Fragment } from 'react';
import { TruncateText } from '@/components/common/truncate-text';
import { PaymentHistoryPaymentRow } from '@/components/pages/_app/sales/sales-table-section/payment-history-payment-row';
import { TableCell, TableRow } from '@/components/ui/table';
import type { PaymentHistoryRowProps } from '@/@types/pages/_app/sales/payment-history-row';
import { usePaymentHistoryRow } from '@/hooks/pages/_app/sales/payment-history-row';

export type { PaymentHistoryRowProps };

export function PaymentHistoryRow(props: PaymentHistoryRowProps) {
  const paymentHistoryRow = usePaymentHistoryRow(props);

  return (
    <Fragment>
      <TableRow className="border-b border-border-default/40 bg-background-surface/20">
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          <TruncateText className="text-inherit">
            {paymentHistoryRow.t('sales.table.paymentHistory.receipt')}
          </TruncateText>
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          <TruncateText className="text-inherit">
            {paymentHistoryRow.t('sales.table.paymentHistory.date')}
          </TruncateText>
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium max-w-48 min-w-0 overflow-hidden">
          <TruncateText className="text-inherit">
            {paymentHistoryRow.t('sales.table.paymentHistory.paidBy')}
          </TruncateText>
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          <TruncateText className="text-inherit">
            {paymentHistoryRow.t('sales.table.paymentHistory.amount')}
          </TruncateText>
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          <TruncateText className="text-inherit">
            {paymentHistoryRow.t('sales.table.paymentHistory.method')}
          </TruncateText>
        </TableCell>
        {paymentHistoryRow.hasActions && (
          <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
            <TruncateText className="text-inherit">
              {paymentHistoryRow.t('sales.table.paymentHistory.actions')}
            </TruncateText>
          </TableCell>
        )}
        <TableCell
          className="text-xs py-2.5"
          colSpan={paymentHistoryRow.fillerColSpan}
        />
      </TableRow>
      {props.payments.length === 0 && (
        <TableRow className="border-b border-border-default/40 bg-background-surface/10">
          <TableCell
            colSpan={props.colSpan}
            className="text-center text-[15px] py-3 text-text-secondary"
          >
            <TruncateText>{paymentHistoryRow.emptyStateLabel}</TruncateText>
          </TableCell>
        </TableRow>
      )}
      {props.payments.map((payment) => (
        <PaymentHistoryPaymentRow
          key={payment.id}
          payment={payment}
          paymentHistoryRow={paymentHistoryRow}
          rowState={paymentHistoryRow.getPaymentRowState(payment)}
          fillerColSpan={paymentHistoryRow.fillerColSpan}
          onPreviewReceipt={props.onPreviewReceipt}
          onUpdateAmount={props.onUpdateAmount}
          onRefund={props.onRefund}
        />
      ))}
    </Fragment>
  );
}
