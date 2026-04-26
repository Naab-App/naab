import { useCallback } from 'react';
import type { DataTableAction } from '@/@types/common/data-table';
import type { InvoiceListItem, InvoiceStatus } from '@/lib/convex/data/invoices';
import { FileArrowDownIcon } from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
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
  const { tab, filters } = useSearch({ from: '/_app/sales' });
  const tabFilter = tab ?? DEFAULT_SALES_TAB_FILTER;

  const statusParam =
    tabFilter === 'all' ? undefined : (tabFilter as InvoiceStatus);

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/sales',
        to: '/sales',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const invoicesTable = useInvoicesTable({
    onDeleteInvoice: props?.onDeleteInvoice,
    status: statusParam,
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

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
        onClick: props.onOpenExportDialog
      }
    : null;

  return {
    ...invoicesTable,
    action,
    tabFilter,
    handleTabFilterChange
  };
}
