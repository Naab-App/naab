import { useCallback, useEffect } from 'react';
import type { DataTableAction } from '@/@types/common/data-table';
import type {
  InvoiceListItem,
  InvoiceStatus
} from '@/lib/convex/data/invoices';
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

export type SalesPageResultHook = ReturnType<typeof useSalesPage>;

export function useSalesPage(props?: SalesPagePropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tab, filters, highlightId, paymentId } = useSearch({
    from: '/_app/sales'
  });
  const tabFilter = tab ?? DEFAULT_SALES_TAB_FILTER;

  const statusParam =
    tabFilter === 'all' ? undefined : (tabFilter as InvoiceStatus);

  const { onFiltersChange } = useUrlFilterSync({ to: '/sales' });

  const invoicesTable = useInvoicesTable({
    onDeleteInvoice: props?.onDeleteInvoice,
    status: statusParam,
    initialFilterParam: filters,
    onFiltersChange
  });

  useEffect(() => {
    if (!highlightId || !paymentId) {
      return;
    }

    const invoice = invoicesTable.data.find((row) => row.id === highlightId);
    if (!invoice || !invoicesTable.canExpand(invoice)) {
      return;
    }

    invoicesTable.expandRow(highlightId);
  }, [highlightId, invoicesTable, paymentId]);

  const handleHighlightHandled = useCallback(() => {
    if (paymentId) {
      return;
    }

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
  }, [navigate, paymentId]);

  const handlePaymentHighlightHandled = useCallback(() => {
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

  const handleTabFilterChange = (value: string) => {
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
  };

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
    handlePaymentHighlightHandled
  };
}
