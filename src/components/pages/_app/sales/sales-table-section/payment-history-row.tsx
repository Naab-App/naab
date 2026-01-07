import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';

import { TableCell, TableRow } from '@/components/ui/table';
import type {
  PaymentMethodType,
  PaymentRecord
} from '@/hooks/pages/_app/sales/sales-table';
import { formatDate } from '@/utils/common';

interface PaymentHistoryRowProps {
  payments: PaymentRecord[];
  colSpan: number;
}

interface PaymentHistoryRowComponentProps {
  props: PaymentHistoryRowProps;
}

function formatCurrency(amount: number): string {
  return '₪' + amount.toLocaleString('en-US', { minimumFractionDigits: 2 });
}

export function PaymentHistoryRow(componentProps: PaymentHistoryRowComponentProps) {
  const props = componentProps.props;
  const { t, i18n } = useTranslation();

  const getPaymentMethodLabel = (method: PaymentMethodType) => {
    const key = `sales.table.paymentHistory.methods.${method}`;
    const label = t(key as never);
    return label === key ? method : label;
  };

  const baseColumnsCount = 5; // spacer + receipt + date + amount + method
  const fillerColSpan = Math.max(1, props.colSpan - baseColumnsCount);

  return (
    <Fragment>
      <TableRow className="border-b border-border-default/40 bg-background-surface/20">
        <TableCell className="w-14 ps-4">
          <div className="w-5" />
        </TableCell>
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
        <TableCell className="text-xs py-2.5" colSpan={fillerColSpan} />
      </TableRow>
      {props.payments.length === 0 && (
        <TableRow className="border-b border-border-default/40 bg-background-surface/10">
          <TableCell className="w-14 ps-4">
            <div className="w-5" />
          </TableCell>
          <TableCell
            colSpan={Math.max(1, props.colSpan - 1)}
            className="text-[15px] py-3 text-text-secondary"
          >
            {t('sales.table.paymentHistory.noPayments' as never)}
          </TableCell>
        </TableRow>
      )}
      {props.payments.map((payment) => (
        <TableRow
          key={payment.id}
          className="border-b border-border-default/40 bg-background-surface/10 hover:bg-background-surface/20"
        >
          <TableCell className="w-14 ps-4">
            <div className="w-5" />
          </TableCell>
          <TableCell className="text-[15px] py-3 text-text-secondary font-mono text-sm">
            {payment.receiptNumber}
          </TableCell>
          <TableCell className="text-[15px] py-3 text-text-primary">
            {formatDate(i18n.language, payment.paymentDate)}
          </TableCell>
          <TableCell className="text-[15px] py-3 text-text-primary font-medium">
            {formatCurrency(payment.amount)}
          </TableCell>
          <TableCell className="text-[15px] py-3">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-secondary/50 text-secondary-foreground text-xs font-medium">
              {getPaymentMethodLabel(payment.paymentMethod)}
            </span>
          </TableCell>
          <TableCell className="text-[15px] py-3" colSpan={fillerColSpan} />
        </TableRow>
      ))}
    </Fragment>
  );
}
