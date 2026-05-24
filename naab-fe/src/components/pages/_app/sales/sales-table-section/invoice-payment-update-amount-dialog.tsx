import { PencilSimpleIcon } from '@phosphor-icons/react';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { InvoicePaymentsExpansionRowHook } from '@/hooks/pages/_app/sales/invoice-payments-expansion-row';

interface InvoicePaymentUpdateAmountDialogProps {
  expansionRow: InvoicePaymentsExpansionRowHook;
}

export function InvoicePaymentUpdateAmountDialog(
  props: InvoicePaymentUpdateAmountDialogProps
) {
  const expansionRow = props.expansionRow;

  return (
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
          data-invalid={!!expansionRow.updateAmountError || undefined}
          autoFocus
        />
        {expansionRow.updateAmountError !== null ? (
          <p className="text-sm text-error">{expansionRow.updateAmountError}</p>
        ) : null}
      </div>
    </DialogWrapper>
  );
}
