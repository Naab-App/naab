import { TrashIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common';
import type { UseDeleteInvoiceDialogHook } from '@/hooks/pages/_app/sales/delete-invoice-dialog';
import { formatCurrency } from '@/utils/common';

interface DeleteInvoiceDialogProps {
  deleteInvoiceDialog: UseDeleteInvoiceDialogHook;
}

export function DeleteInvoiceDialog(props: DeleteInvoiceDialogProps) {
  const { t } = useTranslation();
  const invoice = props.deleteInvoiceDialog.invoice;
  const invoiceNumber = invoice?.invoiceNumber ?? '-';
  const paidAmount = invoice?.paidAmount ?? 0;
  const hasPayments = paidAmount > 0;
  const description = hasPayments
    ? t('sales.deleteInvoiceDialog.descriptionWithPayments' as never, {
        invoiceNumber,
        amount: formatCurrency(paidAmount)
      })
    : t('sales.deleteInvoiceDialog.description' as never, { invoiceNumber });
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      props.deleteInvoiceDialog.closeDialog();
    }
  };
  return (
    <DialogWrapper
      open={props.deleteInvoiceDialog.isOpen}
      onOpenChange={handleOpenChange}
      title={t('sales.deleteInvoiceDialog.title' as never)}
      description={description}
      icon={hasPayments ? WarningCircleIcon : TrashIcon}
      isLoading={props.deleteInvoiceDialog.isDeleting}
      showCloseButton={!props.deleteInvoiceDialog.isDeleting}
      cancelLabel={t('sales.deleteInvoiceDialog.cancelButton' as never)}
      confirmLabel={
        hasPayments
          ? t('common.close')
          : t('sales.deleteInvoiceDialog.confirmButton' as never)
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
