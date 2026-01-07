import { XCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common';
import type { UseDeleteInvoiceDialogHook } from '@/hooks/pages/_app/sales/delete-invoice-dialog';

interface DeleteInvoiceDialogProps {
  deleteInvoiceDialog: UseDeleteInvoiceDialogHook;
}

export function DeleteInvoiceDialog(props: DeleteInvoiceDialogProps) {
  const { t } = useTranslation();
  const invoiceNumber = props.deleteInvoiceDialog.invoice?.invoiceNumber ?? '-';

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
      description={t('sales.deleteInvoiceDialog.description' as never, {
        invoiceNumber
      })}
      icon={XCircleIcon}
      isLoading={props.deleteInvoiceDialog.isDeleting}
      showCloseButton={!props.deleteInvoiceDialog.isDeleting}
      cancelLabel={t('sales.deleteInvoiceDialog.cancelButton' as never)}
      confirmLabel={t('sales.deleteInvoiceDialog.confirmButton' as never)}
      confirmVariant="destructive"
      onConfirm={props.deleteInvoiceDialog.confirmDelete}
    >
      {null}
    </DialogWrapper>
  );
}

