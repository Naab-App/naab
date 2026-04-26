import { useCallback, useState } from 'react';
import {
  hooks as invoiceHooks,
  type InvoiceListItem
} from '@/lib/convex/data/invoices';
import { handleAppError } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export type UseDeleteInvoiceDialogHook = ReturnType<
  typeof useDeleteInvoiceDialog
>;

export function useDeleteInvoiceDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [invoice, setInvoice] = useState<InvoiceListItem | null>(null);
  const deleteInvoice = invoiceHooks.useDeleteInvoice();
  const openDialog = useCallback((invoiceToDelete: InvoiceListItem) => {
    setInvoice(invoiceToDelete);
    setIsOpen(true);
  }, []);
  const closeDialog = () => {
    setIsOpen(false);
  };
  const confirmDelete = () => {
    if (!invoice) {
      return;
    }

    const invoiceId = invoice.id;
    setIsOpen(false);

    void deleteInvoice
      .mutateAsync(invoiceId)
      .then(() => {
        toast.success(t('sales.deleteInvoiceDialog.success'));
      })
      .catch((error: unknown) => {
        handleAppError(error);
      });
  };

  return {
    isOpen,
    invoice,
    canDelete: !!invoice,
    openDialog,
    closeDialog,
    confirmDelete
  };
}
