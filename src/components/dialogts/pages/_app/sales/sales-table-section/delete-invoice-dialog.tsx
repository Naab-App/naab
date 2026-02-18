import { WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog';
import type { UseDeleteInvoiceDialogHook } from '@/hooks/pages/_app/sales/delete-invoice-dialog';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';

interface DeleteInvoiceDialogProps {
  deleteInvoiceDialog: UseDeleteInvoiceDialogHook;
}

export function DeleteInvoiceDialog(props: DeleteInvoiceDialogProps) {
  const { t } = useTranslation();
  const invoice = props.deleteInvoiceDialog.invoice;
  const invoiceNumber = invoice?.invoiceNumber ?? '-';
  const paidAmount = invoice?.paidAmount ?? 0;
  const hasPayments = parseNumeric(paidAmount) > 0;
  const description = hasPayments
    ? t('sales.deleteInvoiceDialog.descriptionWithPayments', {
        invoiceNumber,
        amount: formatCurrency(paidAmount)
      })
    : t('sales.deleteInvoiceDialog.description', { invoiceNumber });
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      props.deleteInvoiceDialog.closeDialog();
    }
  };

  return (
    <DeleteConfirmationDialog
      open={props.deleteInvoiceDialog.isOpen}
      onOpenChange={handleOpenChange}
      title={t('sales.deleteInvoiceDialog.title')}
      description={description}
      icon={hasPayments ? WarningCircleIcon : undefined}
      isLoading={props.deleteInvoiceDialog.isDeleting}
      showCloseButton={!props.deleteInvoiceDialog.isDeleting}
      cancelLabel={t('sales.deleteInvoiceDialog.cancelButton')}
      confirmLabel={
        hasPayments
          ? t('common.close')
          : t('sales.deleteInvoiceDialog.confirmButton')
      }
      confirmVariant={hasPayments ? 'outline' : 'destructive'}
      confirmDisabled={hasPayments}
      onConfirm={
        hasPayments
          ? props.deleteInvoiceDialog.closeDialog
          : props.deleteInvoiceDialog.confirmDelete
      }
    />
  );
}
