import { useCallback, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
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
import { useDialogsStore } from '@/stores/dialogs/store';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

export type VisitFilter =
  | 'past'
  | 'future'
  | 'mine'
  | 'unpaid'
  | 'paid'
  | 'partial';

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

const PAYMENT_FILTERS: VisitFilter[] = ['unpaid', 'paid', 'partial'];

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
  } else if (activeFilters.has('paid')) {
    filters.invoiceStatus = 'paid';
  } else if (activeFilters.has('partial')) {
    filters.invoiceStatus = 'partial';
  }

  return filters;
}

export function useSidebarVisits(options: UseSidebarVisitsOptions) {
  const { t, i18n } = useTranslation();
  const { diagram, patientDetail, onFiltersChange } = options;
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);
  const queryClient = useQueryClient();
  const openDialog = useDialogsStore((state) => state.open);
  const { isMobile, isBelow } = useBreakpoint();
  const direction = useDirection();
  const useDrawerMode = isBelow('xl');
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

  useEffect(() => {
    if (useVisits) return;

    setActiveFilters((prev) => {
      if (!prev.has('past') && !prev.has('future')) {
        return prev;
      }

      const next = new Set(prev);
      next.delete('past');
      next.delete('future');
      onFiltersChange(buildFiltersFromSet(next, diagram.defaultDentistId));

      return next;
    });
  }, [diagram.defaultDentistId, onFiltersChange, useVisits]);

  const toggleFilter = useCallback(
    (filter: VisitFilter) => {
      setIsFilterChanging(true);
      setActiveFilters((prev) => {
        const next = new Set(prev);

        if (next.has(filter)) {
          next.delete(filter);
        } else {
          if (PAYMENT_FILTERS.includes(filter)) {
            for (const pf of PAYMENT_FILTERS) {
              next.delete(pf);
            }
          }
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

  const prefetchInvoice = useCallback(
    (visit: VisitResponse) => {
      if (
        !visit.invoiceId ||
        visit.invoiceStatus === 'paid' ||
        visit.invoiceStatus === 'cancelled' ||
        visit.id.startsWith('temp-')
      ) {
        return;
      }

      void queryClient.prefetchQuery(
        api.invoices.queryOptions.detail(visit.invoiceId)
      );
    },
    [queryClient]
  );

  const handlePayInvoice = useCallback(
    async (visit: VisitResponse) => {
      const invoiceId = visit.invoiceId;
      if (!invoiceId) return;
      if (
        visit.invoiceStatus === 'paid' ||
        visit.invoiceStatus === 'cancelled'
      ) {
        return;
      }

      try {
        const invoice = await queryClient.fetchQuery({
          queryKey: api.invoices.keys.detail(invoiceId),
          queryFn: () => api.invoices.functions.getInvoice(invoiceId),
          staleTime: 0
        });
        // #region agent log
        fetch(
          'http://127.0.0.1:7318/ingest/2ffa0043-8385-4c24-af3a-ecacc3fa03e1',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Debug-Session-Id': '9a37d6'
            },
            body: JSON.stringify({
              sessionId: '9a37d6',
              runId: 'investigation-1',
              hypothesisId: 'H5',
              location:
                'hooks/pages/_app/patient-detail/sidebar-visits.ts:handlePayInvoice',
              message: 'opened payment dialog with fetched invoice',
              data: {
                invoiceId: invoice.id,
                status: invoice.status,
                totalAmount: invoice.totalAmount,
                paidAmount: invoice.paidAmount,
                balance: invoice.balance
              },
              timestamp: Date.now()
            })
          }
        ).catch(() => {});
        // #endregion
        flushSync(() => {
          openDialog('payment', {
            invoice: invoice as InvoiceListItem,
            source: 'sales',
            visitDetails: null
          });
        });
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      }
    },
    [openDialog, queryClient]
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
    useDrawerMode,
    direction,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    handlePayInvoice,
    prefetchInvoice,
    handleGoToCalendar,
    handleGoToPatientInformation,
    sortedVisits,
    activeFilters,
    toggleFilter,
    currentDentistId: diagram.defaultDentistId,
    isFilterChanging
  };
}
