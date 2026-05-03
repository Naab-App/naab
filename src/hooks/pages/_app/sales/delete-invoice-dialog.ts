import {
  hooks as invoiceHooks,
  type InvoiceListItem
} from '@/lib/convex/data/invoices';
import { useState } from 'react';
import { useEntityDialogState } from '@/hooks/common/entity-dialog-state';
import { handleAppError } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export type UseDeleteInvoiceDialogHook = ReturnType<
  typeof useDeleteInvoiceDialog
>;

export function useDeleteInvoiceDialog() {
  const { t } = useTranslation();
  const dialogState = useEntityDialogState<InvoiceListItem>();
  const deleteInvoice = invoiceHooks.useDeleteInvoice();
  const [transferPaidAmountToBalance, setTransferPaidAmountToBalance] =
    useState(false);
  const invoice = dialogState.item;
  const openDialog = (nextInvoice: InvoiceListItem) => {
    setTransferPaidAmountToBalance(false);
    dialogState.open(nextInvoice);
  };
  const closeDialog = () => {
    setTransferPaidAmountToBalance(false);
    dialogState.close();
  };
  const confirmDelete = () => {
    if (!invoice) {
      return;
    }

    const invoiceId = invoice.id;
    closeDialog();

    void deleteInvoice
      .mutateAsync({
        invoiceId,
        transferPaidAmountToBalance
      })
      .then(() => {
        toast.success(t('sales.deleteInvoiceDialog.success'));
      })
      .catch((error: unknown) => {
        handleAppError(error);
      });
  };

  return {
    isOpen: dialogState.isOpen,
    invoice,
    canDelete: !!invoice,
    transferPaidAmountToBalance,
    openDialog,
    closeDialog,
    setTransferPaidAmountToBalance,
    confirmDelete
  };
}
