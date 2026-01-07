import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import type { InvoiceListItem } from '@/api/invoices/types';
import { handleApiError } from '@/utils/common/handle-api-error';

export type UseDeleteInvoiceDialogHook = ReturnType<typeof useDeleteInvoiceDialog>;

export function useDeleteInvoiceDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [invoice, setInvoice] = useState<InvoiceListItem | null>(null);

  const cancelInvoiceMutation = api.invoices.useCancelInvoice();

  const openDialog = (invoiceToDelete: InvoiceListItem) => {
    setInvoice(invoiceToDelete);
    setIsOpen(true);
  };

  const closeDialog = () => {
    if (cancelInvoiceMutation.isPending) {
      return;
    }
    setIsOpen(false);
    setInvoice(null);
  };

  const confirmDelete = async () => {
    if (!invoice) {
      return;
    }

    try {
      await cancelInvoiceMutation.mutateAsync(invoice.id);
      toast.success(t('sales.deleteInvoiceDialog.success' as never));
      setIsOpen(false);
      setInvoice(null);
    } catch (error) {
      handleApiError(error);
    }
  };

  return {
    isOpen,
    invoice,
    isDeleting: cancelInvoiceMutation.isPending,
    openDialog,
    closeDialog,
    confirmDelete
  };
}

