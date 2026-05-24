import { useCallback, useEffect } from 'react';
import type { DataTableAction } from '@/@types/common/data-table';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { FileArrowDownIcon } from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import {
  DEFAULT_SALES_TAB_FILTER,
  type InvoiceTabFilter,
  useInvoicesTable
} from '@/hooks/pages/_app/sales/sales-table';

interface SalesPagePropsHook {
  onDeleteInvoice?: (invoice: InvoiceListItem) => void;
  onOpenExportDialog?: () => void;
}

export type SalesPageHook = ReturnType<typeof useSalesPage>;

function invoiceStatusFromTab(tab: InvoiceTabFilter) {
  return tab === 'all' ? undefined : tab;
}

export function useSalesPage(props?: SalesPagePropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tab, filters, highlightId, paymentId } = useSearch({
    from: '/_app/sales'
  });
  const tabFilter = tab ?? DEFAULT_SALES_TAB_FILTER;
  const { onFiltersChange } = useUrlFilterSync({ to: '/sales' });
  const invoicesTable = useInvoicesTable({
    onDeleteInvoice: props?.onDeleteInvoice,
    status: invoiceStatusFromTab(tabFilter),
    initialFilterParam: filters,
    onFiltersChange
  });
  const { data, expandRow, canExpand } = invoicesTable;

  useEffect(() => {
    if (!highlightId || !paymentId) {
      return;
    }

    const invoice = data.find((row) => row.id === highlightId);
    if (!invoice || !canExpand(invoice)) {
      return;
    }

    expandRow(highlightId);
  }, [highlightId, paymentId, data, expandRow, canExpand]);

  const clearSalesHighlights = useCallback(() => {
    navigate({
      from: '/sales',
      to: '/sales',
      search: (prev) => ({
        ...prev,
        highlightId: undefined,
        paymentId: undefined
      }),
      replace: true
    });
  }, [navigate]);

  const handleHighlightHandled = useCallback(() => {
    if (paymentId) {
      return;
    }

    clearSalesHighlights();
  }, [clearSalesHighlights, paymentId]);

  const handleTabFilterChange = useCallback(
    (value: string) => {
      const nextTab = value as InvoiceTabFilter;
      if (nextTab === tabFilter) {
        return;
      }

      navigate({
        to: '/sales',
        search: (prev) => ({
          ...prev,
          tab: nextTab === DEFAULT_SALES_TAB_FILTER ? undefined : nextTab
        })
      });
    },
    [navigate, tabFilter]
  );

  const action: DataTableAction | null = props?.onOpenExportDialog
    ? {
        label: t('reports.actions.export'),
        icon: FileArrowDownIcon,
        onClick: props.onOpenExportDialog,
        permission: { permission: PERMISSIONS.REPORTS_CREATE }
      }
    : null;

  return {
    ...invoicesTable,
    action,
    tabFilter,
    handleTabFilterChange,
    highlightedRowId: highlightId,
    highlightedPaymentId: paymentId,
    handleHighlightHandled,
    handlePaymentHighlightHandled: clearSalesHighlights
  };
}
