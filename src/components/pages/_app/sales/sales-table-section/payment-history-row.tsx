import { Fragment } from 'react';

import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import type {
  PaymentMethodType,
  PaymentRecord
} from '@/hooks/pages/_app/sales/sales-table';
import { formatDateTime } from '@/utils/common';

interface PaymentHistoryRowProps {
  payments: PaymentRecord[];
  colSpan: number;
  onRefund?: (paymentId: string) => void;
  isRefunding?: boolean;
  refundingPaymentId?: string | null;
}

function formatCurrency(amount: number): string {
  return '₪' + amount.toLocaleString('en-US', { minimumFractionDigits: 2 });
}

export function PaymentHistoryRow(props: PaymentHistoryRowProps) {
  const { t, i18n } = useTranslation();

  const getPaymentMethodLabel = (method: PaymentMethodType) => {
    const key = `sales.table.paymentHistory.methods.${method}`;
    const label = t(key as never);
    return label === key ? method : label;
  };

  const hasActions = Boolean(props.onRefund);
  const baseColumnsCount = 4 + (hasActions ? 1 : 0);
  const fillerColSpan = Math.max(1, props.colSpan - baseColumnsCount);

  return (
    <Fragment>
      <TableRow className="border-b border-border-default/40 bg-background-surface/20">
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          {t('sales.table.paymentHistory.receipt' as never)}
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          {t('sales.table.paymentHistory.date' as never)}
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          {t('sales.table.paymentHistory.amount' as never)}
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          {t('sales.table.paymentHistory.method' as never)}
        </TableCell>
        {hasActions && (
          <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
            {t('sales.table.paymentHistory.actions' as never)}
          </TableCell>
        )}
        <TableCell className="text-xs py-2.5" colSpan={fillerColSpan} />
      </TableRow>
      {props.payments.length === 0 && (
        <TableRow className="border-b border-border-default/40 bg-background-surface/10">
          <TableCell
            colSpan={props.colSpan}
            className="text-[15px] py-3 text-text-secondary"
          >
            {t('sales.table.paymentHistory.noPayments' as never)}
          </TableCell>
        </TableRow>
      )}
      {props.payments.map((payment) => {
        const isCurrentlyRefunding =
          props.isRefunding && props.refundingPaymentId === payment.id;
        return (
          <TableRow
            key={payment.id}
            className="border-b border-border-default/40 bg-background-surface/10 hover:bg-background-surface/20"
          >
            <TableCell className="text-[15px] py-3 text-text-secondary font-mono text-sm">
              {payment.receiptNumber}
            </TableCell>
            <TableCell className="text-[15px] py-3 text-text-primary">
              {formatDateTime(i18n.language, payment.paymentDate)}
            </TableCell>
            <TableCell className="text-[15px] py-3 text-text-primary font-medium">
              {formatCurrency(payment.amount)}
            </TableCell>
            <TableCell className="text-[15px] py-3">
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-secondary/50 text-secondary-foreground text-xs font-medium">
                {getPaymentMethodLabel(payment.paymentMethod)}
              </span>
            </TableCell>
            {props.onRefund && (
              <TableCell className="text-[15px] py-3">
                <Button
                  variant="ghost"
                  size="equal"
                  className="size-7 text-text-secondary hover:text-destructive hover:bg-destructive/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    props.onRefund?.(payment.id);
                  }}
                  disabled={props.isRefunding}
                  title={t('sales.table.paymentHistory.refundTooltip' as never)}
                >
                  <ArrowCounterClockwiseIcon
                    className={`size-4 ${isCurrentlyRefunding ? 'animate-spin' : ''}`}
                    weight="bold"
                  />
                </Button>
              </TableCell>
            )}
            <TableCell className="text-[15px] py-3" colSpan={fillerColSpan} />
          </TableRow>
        );
      })}
    </Fragment>
  );
}
