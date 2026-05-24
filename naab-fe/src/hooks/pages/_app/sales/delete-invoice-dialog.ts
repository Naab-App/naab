import { useCallback, useRef, useState } from 'react';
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
  const deleteInFlightRef = useRef(false);
  const [transferPaidAmountToBalance, setTransferPaidAmountToBalance] =
    useState(false);

  const resetTransferOption = useCallback(() => {
    setTransferPaidAmountToBalance(false);
  }, []);

  const openDialog = useCallback(
    (nextInvoice: InvoiceListItem) => {
      resetTransferOption();
      entityDialogState.open(nextInvoice);
    },
    [entityDialogState.open, resetTransferOption]
  );

  const closeDialog = useCallback(() => {
    resetTransferOption();
    entityDialogState.close();
  }, [entityDialogState.close, resetTransferOption]);

  const confirmDelete = useCallback(() => {
    const selectedInvoice = entityDialogState.item;
    if (deleteInFlightRef.current || !selectedInvoice) {
      return;
    }

    const invoiceId = selectedInvoice.id;
    const shouldTransferPaidAmount = transferPaidAmountToBalance;

    deleteInFlightRef.current = true;
    closeDialog();

    void deleteInvoice
      .mutateAsync({
        invoiceId,
        transferPaidAmountToBalance: shouldTransferPaidAmount
      })
      .then(() => {
        toast.success(t('sales.deleteInvoiceDialog.success'));
      })
      .catch((error: unknown) => {
        handleError(error);
      })
      .finally(() => {
        deleteInFlightRef.current = false;
      });
  }, [
    closeDialog,
    deleteInvoice,
    entityDialogState.item,
    t,
    transferPaidAmountToBalance
  ]);

  return {
    isOpen: entityDialogState.isOpen,
    invoice: entityDialogState.item,
    transferPaidAmountToBalance,
    openDialog,
    closeDialog,
    setTransferPaidAmountToBalance,
    confirmDelete
  };
}
