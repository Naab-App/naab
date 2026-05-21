import { WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import type { UseDeleteInvoiceDialogHook } from '@/hooks/pages/_app/sales/delete-invoice-dialog';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { invoiceNumberOrDash } from '@/utils/common/format-invoice-display';

interface DeleteInvoiceDialogProps {
  deleteInvoiceDialog: UseDeleteInvoiceDialogHook;
}

export function DeleteInvoiceDialog(props: DeleteInvoiceDialogProps) {
  const { t } = useTranslation();
  const invoice = props.deleteInvoiceDialog.invoice;
  const invoiceNumber = invoiceNumberOrDash(invoice?.invoiceNumber);
  const paidAmount = invoice?.paidAmount ?? 0;
  const hasPayments = parseNumeric(paidAmount) > 0;
  const description = t('sales.deleteInvoiceDialog.description', {
    invoiceNumber
  });
  const checkboxId = 'delete-invoice-transfer-balance';
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      props.deleteInvoiceDialog.closeDialog();
    }
  };
  const toggleTransferPaidAmount = () => {
    props.deleteInvoiceDialog.setTransferPaidAmountToBalance(
      !props.deleteInvoiceDialog.transferPaidAmountToBalance
    );
  };

  return (
    <DeleteConfirmationDialog
      open={props.deleteInvoiceDialog.isOpen}
      onOpenChange={handleOpenChange}
      title={t('sales.deleteInvoiceDialog.title')}
      description={description}
      icon={hasPayments ? WarningCircleIcon : undefined}
      cancelLabel=""
      confirmLabel={t('sales.deleteInvoiceDialog.confirmButton')}
      confirmVariant="destructive"
      onConfirm={props.deleteInvoiceDialog.confirmDelete}
    >
      {hasPayments ? (
        <div className="px-6">
          <div
            className="group flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border-default bg-background-base px-4 py-3 text-sm transition-colors hover:bg-secondary/30"
            onClick={toggleTransferPaidAmount}
          >
            <Checkbox
              id={checkboxId}
              size="lg"
              checked={props.deleteInvoiceDialog.transferPaidAmountToBalance}
              onCheckedChange={(checked) =>
                props.deleteInvoiceDialog.setTransferPaidAmountToBalance(
                  checked === true
                )
              }
              onClick={(event) => event.stopPropagation()}
            />
            <div className="flex min-w-0 flex-1 items-center">
              <Label
                htmlFor={checkboxId}
                onClick={(event) => event.stopPropagation()}
                className="min-w-0 cursor-pointer text-sm font-normal leading-none text-text-primary"
              >
                <TruncateText className="text-inherit">
                  {t('sales.deleteInvoiceDialog.transferBalanceLabel', {
                    amount: formatCurrency(paidAmount)
                  })}
                </TruncateText>
              </Label>
            </div>
          </div>
        </div>
      ) : null}
    </DeleteConfirmationDialog>
  );
}
