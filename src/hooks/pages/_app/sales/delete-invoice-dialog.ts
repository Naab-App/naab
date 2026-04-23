import { useCallback, useState } from 'react';
import type { InvoiceListItem } from '@/lib/convex/api';
import { api } from '@/lib/convex/live-data';
import type { DentistContext } from '@/lib/convex/live-data/invoices/cache-utils';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { usePermissions } from '@/hooks/common/permissions';
import { handleApiError } from '@/utils/common/handle-api-error';

export type UseDeleteInvoiceDialogHook = ReturnType<
  typeof useDeleteInvoiceDialog
>;

function extractDentistContext(
  invoice: InvoiceListItem | null,
  myDentistId: string | null
): DentistContext | undefined {
  if (!invoice || !myDentistId) {
    return undefined;
  }

  const invoiceRecord = invoice as unknown as Record<string, unknown>;
  const visitData = invoiceRecord.visit as
    | { dentistId?: string | null; commissionRate?: number | null }
    | null
    | undefined;
  const invoiceDentistId = visitData?.dentistId ?? null;

  if (!invoiceDentistId) {
    return undefined;
  }

  return {
    myDentistId,
    invoiceDentistId,
    commissionRate: visitData?.commissionRate ?? 0
  };
}

export function useDeleteInvoiceDialog() {
  const { t } = useTranslation();
  const permissions = usePermissions();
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
    const dentistContext = extractDentistContext(
      invoice,
      permissions.dentistId
    );
    setIsOpen(false);
    void deleteInvoiceMutation
      .mutateAsync({
        invoiceId,
        visitId,
        treatmentPlanId,
        patientId,
        dentistContext
      })
      .then(() => {
        toast.success(t('sales.deleteInvoiceDialog.success'));
      })
      .catch((error: unknown) => {
        handleApiError(error);
      });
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
