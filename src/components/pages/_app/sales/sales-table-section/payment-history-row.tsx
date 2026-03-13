import { Fragment } from 'react';
import {
  ArrowCounterClockwiseIcon,
  EyeIcon,
  PencilSimpleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import { TableCell, TableRow } from '@/components/ui/table';
import type {
  PaymentMethodType,
  PaymentRecord
} from '@/hooks/pages/_app/sales/sales-table';
import { formatCurrency } from '@/utils/common/currency';
import { formatDateTime } from '@/utils/common/date-format';

interface PaymentHistoryRowProps {
  payments: PaymentRecord[];
  colSpan: number;
  onRefund?: (paymentId: string) => void;
  onUpdateAmount?: (paymentId: string) => void;
  onPreviewReceipt?: (paymentId: string) => void;
}

export function PaymentHistoryRow(props: PaymentHistoryRowProps) {
  const { t, i18n } = useTranslation();

  const getPaymentMethodLabel = (method: PaymentMethodType) => {
    const key = `sales.table.paymentHistory.methods.${method}`;
    const label = t(key);

    return label === key ? method : label;
  };

  const hasActions =
    Boolean(props.onRefund) ||
    Boolean(props.onUpdateAmount) ||
    Boolean(props.onPreviewReceipt);
  const baseColumnsCount = 4 + (hasActions ? 1 : 0);
  const fillerColSpan = Math.max(1, props.colSpan - baseColumnsCount);

  return (
    <Fragment>
      <TableRow className="border-b border-border-default/40 bg-background-surface/20">
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          {t('sales.table.paymentHistory.receipt')}
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          {t('sales.table.paymentHistory.date')}
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          {t('sales.table.paymentHistory.amount')}
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          {t('sales.table.paymentHistory.method')}
        </TableCell>
        {hasActions && (
          <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
            {t('sales.table.paymentHistory.actions')}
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
            {t('sales.table.paymentHistory.noPayments')}
          </TableCell>
        </TableRow>
      )}
      {props.payments.map((payment) => {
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
            {hasActions && (
              <TableCell className="text-[15px] py-3">
                <div className="flex items-center gap-1">
                  {props.onPreviewReceipt && (
                    <IconButton
                      variant="ghost"
                      size="equal"
                      className="size-6 p-0 text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50"
                      onClick={(e) => {
                        e.stopPropagation();
                        props.onPreviewReceipt?.(payment.id);
                      }}
                      icon={
                        <EyeIcon className="size-3.5" weight="bold" />
                      }
                      tooltip={t(
                        'sales.table.paymentHistory.previewReceiptTooltip'
                      )}
                    />
                  )}
                  {props.onUpdateAmount && (
                    <IconButton
                      variant="ghost"
                      size="equal"
                      className="size-6 p-0 text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50"
                      onClick={(e) => {
                        e.stopPropagation();
                        props.onUpdateAmount?.(payment.id);
                      }}
                      icon={
                        <PencilSimpleIcon className="size-3.5" weight="bold" />
                      }
                      tooltip={t(
                        'sales.table.paymentHistory.updateAmountTooltip'
                      )}
                    />
                  )}
                  {props.onRefund && (
                    <IconButton
                      variant="ghost"
                      size="equal"
                      className="size-6 p-0 text-text-secondary hover:text-destructive hover:bg-destructive/10 active:bg-destructive/15"
                      onClick={(e) => {
                        e.stopPropagation();
                        props.onRefund?.(payment.id);
                      }}
                      icon={
                        <ArrowCounterClockwiseIcon
                          className="size-3.5"
                          weight="bold"
                        />
                      }
                      tooltip={t('sales.table.paymentHistory.refundTooltip')}
                    />
                  )}
                </div>
              </TableCell>
            )}
            <TableCell className="text-[15px] py-3" colSpan={fillerColSpan} />
          </TableRow>
        );
      })}
    </Fragment>
  );
}
