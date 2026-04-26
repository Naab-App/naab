import { useCallback, useState } from 'react';
import type { InvoiceListItem } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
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
  const activeClinic = useQuery(convexApi.clinics.getActive, {});
  const removeInvoice = useMutation(convexApi.invoices.remove);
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
    const clinicId = activeClinic?.id;

    if (!clinicId) {
      handleAppError(new Error('No active clinic'));

      return;
    }

    void removeInvoice({ clinicId, invoiceId })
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
