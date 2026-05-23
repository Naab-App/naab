import { useState } from 'react';
import {
  type InvoiceListItem,
  hooks as invoiceHooks
} from '@/lib/convex/data/invoices';
import { handleError } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useEntityDialogState } from '@/hooks/common/entity-dialog-state';

export type UseDeleteInvoiceDialogHook = ReturnType<
  typeof useDeleteInvoiceDialog
>;

export function useDeleteInvoiceDialog() {
  const { t } = useTranslation();
  const entityDialogState = useEntityDialogState<InvoiceListItem>();
  const deleteInvoice = invoiceHooks.useDeleteInvoice();
  const [transferPaidAmountToBalance, setTransferPaidAmountToBalance] =
    useState(false);
  const invoice = entityDialogState.item;

  const openDialog = (nextInvoice: InvoiceListItem) => {
    setTransferPaidAmountToBalance(false);
    entityDialogState.open(nextInvoice);
  };

  const closeDialog = () => {
    setTransferPaidAmountToBalance(false);
    entityDialogState.close();
  };

  const confirmDelete = () => {
    if (!invoice) {
      return;
    }

    const invoiceId = invoice.id;
    const shouldTransferPaidAmountToBalance = transferPaidAmountToBalance;
    closeDialog();

    void deleteInvoice
      .mutateAsync({
        invoiceId,
        transferPaidAmountToBalance: shouldTransferPaidAmountToBalance
      })
      .then(() => {
        toast.success(t('sales.deleteInvoiceDialog.success'));
      })
      .catch((error: unknown) => {
        handleError(error);
      });
  };

  return {
    isOpen: entityDialogState.isOpen,
    invoice,
    canDelete: !!invoice,
    transferPaidAmountToBalance,
    openDialog,
    closeDialog,
    setTransferPaidAmountToBalance,
    confirmDelete
  };
}
