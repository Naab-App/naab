import type { MouseEvent } from 'react';
import { ReceiptIcon } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import {
  formatCurrency,
  formatCurrencyAmountOnly,
  parseNumeric
} from '@/utils/common/currency';

interface SidebarCardFooterProps {
  totalPrice: number | string;
  invoiceId?: string | null;
  invoicePaidAmount?: number | string | null;
  canViewInvoiceAmount?: boolean;
  canPay: boolean;
  payLabel: string;
  onPayInvoice?: (event: MouseEvent<HTMLButtonElement>) => void;
}

export function SidebarCardFooter(props: SidebarCardFooterProps) {
  const total = parseNumeric(props.totalPrice);
  const paid = Math.min(parseNumeric(props.invoicePaidAmount), total);

  return (
    <div className="flex items-center justify-between gap-3 border-t border-border-default px-4 pt-2.5 pb-3">
      <div
        className="flex min-w-0 flex-wrap items-baseline gap-x-0.5 gap-y-0.5 text-base font-medium leading-6 tabular-nums"
        dir="ltr"
      >
        <span translate="no" className="text-text-primary">
          {formatCurrency(total)}
        </span>
        {props.canViewInvoiceAmount !== false ? (
          <>
            <span className="font-normal text-text-secondary">/</span>
            <span translate="no" className="text-success">
              {formatCurrencyAmountOnly(paid)}
            </span>
          </>
        ) : null}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-7 gap-1 rounded-lg border-border-default bg-background-base px-2.5 text-xs font-normal text-text-primary shadow-none"
        onClick={props.onPayInvoice}
        disabled={!props.canPay}
      >
        <ReceiptIcon className="size-3.5 shrink-0" weight="duotone" />
        {props.payLabel}
      </Button>
    </div>
  );
}
