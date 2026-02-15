import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import type { InvoiceListItem } from '@/api/invoices/types';
import type { VisitResponse } from '@/api/visits/types';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

export type SidebarVisitsHook = ReturnType<typeof useSidebarVisits>;

interface UseSidebarVisitsOptions {
  diagram: TeethDiagramHook;
  patientDetail: PatientDetailHook;
}

function getVisitSortTimestamp(visit: VisitResponse): number {
  const source = visit.scheduledAt ?? visit.createdAt;
  const parsed = new Date(source).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

export function useSidebarVisits(options: UseSidebarVisitsOptions) {
  const { t, i18n } = useTranslation();
  const { diagram, patientDetail } = options;
  const queryClient = useQueryClient();
  const paymentDialog = usePaymentDialog();
  const { isMobile } = useBreakpoint();
  const direction = useDirection();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const handleGoToCalendar = useCallback(() => {
    patientDetail.setActiveTab('visit-history');
  }, [patientDetail]);

  const handleGoToPatientInformation = useCallback(() => {
    patientDetail.setActiveTab('patient-information');
  }, [patientDetail]);

  const handlePayInvoice = useCallback(
    async (visit: VisitResponse) => {
      if (!visit.invoiceId) return;
      if (
        visit.invoiceStatus === 'paid' ||
        visit.invoiceStatus === 'cancelled'
      ) {
        return;
      }

      try {
        const invoice = await queryClient.ensureQueryData(
          api.invoices.queryOptions.detail(visit.invoiceId)
        );
        paymentDialog.openDialog(invoice as InvoiceListItem);
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      }
    },
    [paymentDialog, queryClient]
  );

  const sortedVisits = useMemo(() => {
    return [...diagram.visits].sort((a, b) => {
      return getVisitSortTimestamp(a) - getVisitSortTimestamp(b);
    });
  }, [diagram.visits]);

  return {
    t,
    locale: i18n.language,
    diagram,
    isMobile,
    direction,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    handlePayInvoice,
    handleGoToCalendar,
    handleGoToPatientInformation,
    sortedVisits
  };
}
