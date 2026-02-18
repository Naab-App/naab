import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/api';
import type { InvoiceListItem } from '@/api/invoices/types';
import type { VisitListFilters, VisitResponse } from '@/api/visits/types';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

export type VisitFilter = 'past' | 'future' | 'mine' | 'unpaid';

export type SidebarVisitsHook = ReturnType<typeof useSidebarVisits>;

interface UseSidebarVisitsOptions {
  diagram: TeethDiagramHook;
  patientDetail: PatientDetailHook;
  onFiltersChange: (filters: VisitListFilters) => void;
}

function getVisitSortTimestamp(visit: VisitResponse): number {
  const source = visit.scheduledAt ?? visit.createdAt;
  const parsed = new Date(source).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

function buildFiltersFromSet(
  activeFilters: Set<VisitFilter>,
  defaultDentistId: string | null
): VisitListFilters {
  const filters: VisitListFilters = {};

  if (activeFilters.has('past')) {
    filters.end = new Date().toISOString();
  }

  if (activeFilters.has('future')) {
    filters.upcomingOnly = true;
  }

  if (activeFilters.has('mine') && defaultDentistId) {
    filters.dentistId = defaultDentistId;
  }

  if (activeFilters.has('unpaid')) {
    filters.unpaidOnly = true;
  }

  return filters;
}

export function useSidebarVisits(options: UseSidebarVisitsOptions) {
  const { t, i18n } = useTranslation();
  const { diagram, patientDetail, onFiltersChange } = options;
  const queryClient = useQueryClient();
  const paymentDialog = usePaymentDialog();
  const { isMobile } = useBreakpoint();
  const direction = useDirection();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState<Set<VisitFilter>>(
    new Set()
  );
  const [isFilterChanging, setIsFilterChanging] = useState(false);

  useEffect(() => {
    if (!diagram.isFetching && isFilterChanging) {
      setIsFilterChanging(false);
    }
  }, [diagram.isFetching, isFilterChanging]);

  const toggleFilter = useCallback(
    (filter: VisitFilter) => {
      setIsFilterChanging(true);
      setActiveFilters((prev) => {
        const next = new Set(prev);

        if (next.has(filter)) {
          next.delete(filter);
        } else {
          next.add(filter);
        }

        onFiltersChange(buildFiltersFromSet(next, diagram.defaultDentistId));

        return next;
      });
    },
    [diagram.defaultDentistId, onFiltersChange]
  );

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
    return [...diagram.visits].sort(
      (a, b) => getVisitSortTimestamp(a) - getVisitSortTimestamp(b)
    );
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
    sortedVisits,
    activeFilters,
    toggleFilter,
    currentDentistId: diagram.defaultDentistId,
    isFilterChanging
  };
}
