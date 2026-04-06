import { useCallback, useState } from 'react';
import { api } from '@/api';
import type { InvoiceListItem } from '@/api/invoices/types';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { handleApiError } from '@/utils/common/handle-api-error';

export type UseDeleteInvoiceDialogHook = ReturnType<
  typeof useDeleteInvoiceDialog
>;

export function useDeleteInvoiceDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [invoice, setInvoice] = useState<InvoiceListItem | null>(null);
  const deleteInvoiceMutation = api.invoices.hooks.useDeleteInvoice();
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
    const visitId =
      invoice.visitId ??
      (invoice.visit as { id?: string } | null | undefined)?.id ??
      null;
    const treatmentPlanId =
      invoice.treatmentPlanId ??
      (invoice.treatmentPlan as { id?: string } | null | undefined)?.id ??
      null;
    const patientId =
      invoice.patientId ??
      (invoice.patient as { id?: string } | null | undefined)?.id ??
      null;
    setIsOpen(false);
    deleteInvoiceMutation.mutate(
      { invoiceId, visitId, treatmentPlanId, patientId },
      {
        onSuccess: () => toast.success(t('sales.deleteInvoiceDialog.success')),
        onError: (error: unknown) => handleApiError(error)
      }
    );
  };

  return {
    isOpen,
    invoice,
    canDelete: Boolean(invoice),
    openDialog,
    closeDialog,
    confirmDelete
  };
}
