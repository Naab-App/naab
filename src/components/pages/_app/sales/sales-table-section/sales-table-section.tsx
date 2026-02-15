import type { InvoiceListItem } from '@/api/invoices/types';
import { useTranslation } from 'react-i18next';
import { DataTableActionBar } from '@/components/common/data-table/data-table-action-bar';
import { DataTableCore } from '@/components/common/data-table/data-table-core';
import { DataTablePagination } from '@/components/common/data-table/data-table-pagination';
import { DataTableTabs } from '@/components/common/data-table/data-table-tabs';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { DeleteInvoiceDialog } from '@/components/dialogts/pages/_app/sales/sales-table-section/delete-invoice-dialog';
import { InvoicePaymentsExpansionRow } from '@/components/pages/_app/sales/sales-table-section/invoice-payments-expansion-row';
import type { SalesTableSectionHook } from '@/hooks/pages/_app/sales/sales-table-section';
import { cn } from '@/utils/common/cn';

interface SalesTableSectionProps {
  salesTableSection: SalesTableSectionHook;
}

export function SalesTableSection(props: SalesTableSectionProps) {
  const { t } = useTranslation();
  const {
    deleteInvoiceDialog,
    salesTable,
    dataTable,
    columnSettings,
    advancedFilters,
    isDataFetching,
    shouldHoldData,
    shouldShowLoadingState,
    handleRowClick,
    handleTabChange,
    isInvoiceRowClickable,
    shouldIgnoreInvoiceRowClick,
    getInvoiceRowClassName,
    isInvoiceRowExpanded
  } = props.salesTableSection;

  const renderExpandedInvoiceRow = (
    invoice: InvoiceListItem,
    colSpan: number
  ) => (
    <InvoicePaymentsExpansionRow
      payments={invoice.payments}
      colSpan={colSpan}
      invoiceId={invoice.id}
    />
  );

  return (
    <>
      <div
        className="flex flex-col h-full w-full overflow-hidden px-4 pb-4 md:pb-4"
        aria-busy={isDataFetching}
      >
        <DataTableTabs
          dataTable={{ ...dataTable, handleTabChange }}
          tabsConfig={salesTable.tabs}
          allLabel={salesTable.labels.allTabLabel}
        />
        <div className="mt-2 md:mt-4 max-md:mb-1 shrink-0">
          <DataTableActionBar
            dataTable={dataTable}
            action={salesTable.action ?? undefined}
            searchPlaceholder={salesTable.labels.searchPlaceholder}
            onSearchChange={salesTable.onSearchChange}
            columnSettings={columnSettings}
            advancedFilters={advancedFilters}
          />
        </div>
        <div className="mt-3 md:mt-6 flex-1 min-h-0 relative">
          {shouldShowLoadingState ? (
            <div className="flex h-full items-center justify-center rounded-xl bg-background/40 animate-in fade-in duration-200">
              <LoadingSpinner color="primary" size="xs" removePadding />
              <span className="sr-only">{t('common.tooltips.loading')}</span>
            </div>
          ) : (
            <>
              <DataTableCore
                dataTable={dataTable}
                labels={salesTable.labels}
                rowActions={salesTable.rowActions}
                onRowClick={shouldHoldData ? undefined : handleRowClick}
                isRowClickable={isInvoiceRowClickable}
                shouldIgnoreRowClick={shouldIgnoreInvoiceRowClick}
                getRowClassName={getInvoiceRowClassName}
                isRowExpanded={isInvoiceRowExpanded}
                canExpand={salesTable.canExpand}
                renderExpandedRow={renderExpandedInvoiceRow}
                onColumnReorder={columnSettings.reorderColumns}
              />
              <div
                className={cn(
                  'absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-background/40 backdrop-blur-sm transition-all duration-300 ease-out',
                  shouldHoldData
                    ? 'opacity-100 visible'
                    : 'opacity-0 invisible pointer-events-none'
                )}
                role="status"
                aria-live="polite"
              >
                <LoadingSpinner color="primary" size="xs" removePadding />
                <span className="sr-only">{t('common.tooltips.loading')}</span>
              </div>
            </>
          )}
        </div>
        <div
          className={cn(
            'shrink-0 mt-auto transition-opacity duration-200',
            (shouldHoldData || shouldShowLoadingState) &&
              'pointer-events-none opacity-50'
          )}
        >
          <DataTablePagination
            dataTable={dataTable}
            labels={salesTable.labels}
          />
        </div>
      </div>
      <DeleteInvoiceDialog deleteInvoiceDialog={deleteInvoiceDialog} />
    </>
  );
}
