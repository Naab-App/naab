import { Fragment, useEffect, useRef, useState } from 'react';
import {
  ArrowCounterClockwiseIcon,
  EyeIcon,
  PencilSimpleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { IconButton } from '@/components/ui/icon-button';
import { TableCell, TableRow } from '@/components/ui/table';
import type {
  PaymentMethodType,
  PaymentRecord
} from '@/hooks/pages/_app/sales/sales-table';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';
import { formatDateTime } from '@/utils/common/date-format';

interface PaymentHistoryRowProps {
  payments: PaymentRecord[];
  isLoading?: boolean;
  colSpan: number;
  highlightedPaymentId?: string;
  onRefund?: (paymentId: string) => void;
  onUpdateAmount?: (paymentId: string) => void;
  onPreviewReceipt?: (paymentId: string) => void;
  onPreviewReceiptIntent?: (paymentId: string) => void;
  onHighlightHandled?: () => void;
}

export function PaymentHistoryRow(props: PaymentHistoryRowProps) {
  const { t, i18n } = useTranslation();
  const paymentRowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());
  const highlightEnterFrameRef = useRef<number | null>(null);
  const highlightTimeoutRef = useRef<number | null>(null);
  const [activeHighlightedPaymentId, setActiveHighlightedPaymentId] = useState<
    string | undefined
  >();
  const [
    shouldSuppressHighlightedPaymentTransition,
    setShouldSuppressHighlightedPaymentTransition
  ] = useState(false);

  useEffect(() => {
    if (!props.highlightedPaymentId) {
      return;
    }

    const targetRow = paymentRowRefs.current.get(props.highlightedPaymentId);
    if (!targetRow) {
      return;
    }

    targetRow.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest'
    });

    if (highlightEnterFrameRef.current !== null) {
      window.cancelAnimationFrame(highlightEnterFrameRef.current);
    }
    if (highlightTimeoutRef.current !== null) {
      window.clearTimeout(highlightTimeoutRef.current);
    }

    setActiveHighlightedPaymentId(props.highlightedPaymentId);
    setShouldSuppressHighlightedPaymentTransition(true);
    highlightEnterFrameRef.current = window.requestAnimationFrame(() => {
      setShouldSuppressHighlightedPaymentTransition(false);
      highlightEnterFrameRef.current = null;
    });
    highlightTimeoutRef.current = window.setTimeout(() => {
      setActiveHighlightedPaymentId((current) =>
        current === props.highlightedPaymentId ? undefined : current
      );
      highlightTimeoutRef.current = null;
    }, 2200);
    props.onHighlightHandled?.();
  }, [props.highlightedPaymentId, props.onHighlightHandled]);

  useEffect(
    () => () => {
      if (highlightEnterFrameRef.current !== null) {
        window.cancelAnimationFrame(highlightEnterFrameRef.current);
      }
      if (highlightTimeoutRef.current !== null) {
        window.clearTimeout(highlightTimeoutRef.current);
      }
    },
    []
  );

  const getPaymentMethodLabel = (method: PaymentMethodType) => {
    const key = `sales.table.paymentHistory.methods.${method}`;
    const label = t(key);

    return label === key ? method : label;
  };

  const hasActions = props.payments.some(
    (payment) =>
      !payment.isReadOnly &&
      (!!props.onRefund || !!props.onUpdateAmount || !!props.onPreviewReceipt)
  );
  const baseColumnsCount = 5 + (hasActions ? 1 : 0);
  const fillerColSpan = Math.max(1, props.colSpan - baseColumnsCount);

  return (
    <Fragment>
      <TableRow className="border-b border-border-default/40 bg-background-surface/20">
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          <TruncateText className="text-inherit">
            {t('sales.table.paymentHistory.receipt')}
          </TruncateText>
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          <TruncateText className="text-inherit">
            {t('sales.table.paymentHistory.date')}
          </TruncateText>
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium max-w-48 min-w-0 overflow-hidden">
          <TruncateText className="text-inherit">
            {t('sales.table.paymentHistory.paidBy')}
          </TruncateText>
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          <TruncateText className="text-inherit">
            {t('sales.table.paymentHistory.amount')}
          </TruncateText>
        </TableCell>
        <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
          <TruncateText className="text-inherit">
            {t('sales.table.paymentHistory.method')}
          </TruncateText>
        </TableCell>
        {hasActions && (
          <TableCell className="text-xs py-2.5 text-text-secondary uppercase tracking-wider font-medium">
            <TruncateText className="text-inherit">
              {t('sales.table.paymentHistory.actions')}
            </TruncateText>
          </TableCell>
        )}
        <TableCell className="text-xs py-2.5" colSpan={fillerColSpan} />
      </TableRow>
      {props.payments.length === 0 && (
        <TableRow className="border-b border-border-default/40 bg-background-surface/10">
          <TableCell
            colSpan={props.colSpan}
            className="text-center text-[15px] py-3 text-text-secondary"
          >
            <TruncateText>
              {props.isLoading
                ? t('common.loading')
                : t('sales.table.paymentHistory.noPayments')}
            </TruncateText>
          </TableCell>
        </TableRow>
      )}
      {props.payments.map((payment) => {
        const canPreviewReceipt =
          !!props.onPreviewReceipt && !payment.isReadOnly;
        const canUpdateAmount = !!props.onUpdateAmount && !payment.isReadOnly;
        const canRefund = !!props.onRefund && !payment.isReadOnly;
        const isHighlighted = activeHighlightedPaymentId === payment.id;

        return (
          <TableRow
            key={payment.id}
            ref={(node) => {
              if (node) {
                paymentRowRefs.current.set(payment.id, node);
              } else {
                paymentRowRefs.current.delete(payment.id);
              }
            }}
            className={cn(
              'border-b border-border-default/40 bg-background-surface/10 hover:bg-background-surface/20',
              isHighlighted &&
                'bg-primary/10 hover:bg-primary/10 [&>td]:bg-primary/10 [&:hover>td]:bg-primary/10',
              isHighlighted &&
                shouldSuppressHighlightedPaymentTransition &&
                '[&>td]:!transition-none'
            )}
          >
            <TableCell className="text-[15px] py-3 text-text-secondary font-mono text-sm">
              <TruncateText className="text-inherit">
                {payment.receiptNumber}
              </TruncateText>
            </TableCell>
            <TableCell className="text-[15px] py-3 text-text-primary">
              <TruncateText className="text-inherit">
                {formatDateTime(i18n.language, payment.paymentDate)}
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
                  {getPaymentMethodLabel(payment.paymentMethod)}
                </TruncateText>
              </span>
            </TableCell>
            {hasActions && (
              <TableCell className="text-[15px] py-3">
                <div className="flex items-center gap-1.5">
                  {canPreviewReceipt && (
                    <IconButton
                      variant="ghost"
                      size="equal"
                      className="size-7 p-0 text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50"
                      onFocus={() => props.onPreviewReceiptIntent?.(payment.id)}
                      onMouseEnter={() =>
                        props.onPreviewReceiptIntent?.(payment.id)
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        props.onPreviewReceipt?.(payment.id);
                      }}
                      icon={EyeIcon}
                      iconProps={{ className: 'size-4' }}
                      tooltip={t(
                        'sales.table.paymentHistory.previewReceiptTooltip'
                      )}
                    />
                  )}
                  {canUpdateAmount && (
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
                      tooltip={t(
                        'sales.table.paymentHistory.updateAmountTooltip'
                      )}
                    />
                  )}
                  {canRefund && (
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
