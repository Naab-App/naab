import { useCallback, type MouseEvent, type PointerEvent } from 'react';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { cn } from '@/utils/common/cn';
import { shouldIgnoreDataTableRowClick } from '@/utils/common/data-table-row-click';

export function useInvoiceDataTableRowInteractions(
  isRowExpanded: (rowId: string) => boolean
) {
  const shouldIgnoreInvoiceRowClick = useCallback(
    (
      _invoice: InvoiceListItem,
      event: MouseEvent<HTMLTableRowElement> | PointerEvent<HTMLTableRowElement>
    ) => shouldIgnoreDataTableRowClick(event),
    []
  );

  const getInvoiceRowClassName = useCallback(
    (invoice: InvoiceListItem) =>
      cn(
        'hover:bg-background-surface/30',
        isRowExpanded(invoice.id) && 'bg-background-surface/20'
      ),
    [isRowExpanded]
  );

  const isInvoiceRowExpanded = useCallback(
    (invoice: InvoiceListItem) => isRowExpanded(invoice.id),
    [isRowExpanded]
  );

  return {
    shouldIgnoreInvoiceRowClick,
    getInvoiceRowClassName,
    isInvoiceRowExpanded
  };
}
