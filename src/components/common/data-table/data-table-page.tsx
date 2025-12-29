import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';

import { DataTableActionBar } from './data-table-action-bar';
import { DataTableCore } from './data-table-core';
import { DataTablePagination } from './data-table-pagination';
import { DataTableTabs } from './data-table-tabs';
import { useDataTable } from '@/hooks/common/data-table';
import { cn } from '@/utils/common';

interface DataTablePageLabels {
  allTabLabel?: string;
  entriesLabel?: string;
  entriesIcon?: Icon;
  previousLabel?: string;
  nextLabel?: string;
  documentsLabel?: string;
  documentsSingularLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ElementType;
}

interface DataTablePageProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  tabs?: DataTableTabsConfig<TData>;
  action?: DataTableAction;
  pageSize?: number;
  labels?: DataTablePageLabels;
  onRowClick?: (row: TData) => void;
  containerClassName?: string;
}

interface DataTablePageComponentProps<TData, TValue> {
  props: DataTablePageProps<TData, TValue>;
}

export function DataTablePage<TData, TValue = unknown>(
  props: DataTablePageComponentProps<TData, TValue>
) {
  const pageProps = props.props;

  const dataTable = useDataTable({
    columns: pageProps.columns,
    data: pageProps.data,
    tabs: pageProps.tabs,
    pageSize: pageProps.pageSize
  });

  const tabsProps = {
    dataTable,
    tabs: pageProps.tabs?.tabs || [],
    allLabel: pageProps.labels?.allTabLabel
  };

  const actionBarProps = {
    dataTable,
    action: pageProps.action,
    entriesLabel: pageProps.labels?.entriesLabel,
    entriesIcon: pageProps.labels?.entriesIcon
  };

  const coreProps = {
    dataTable,
    emptyTitle: pageProps.labels?.emptyTitle,
    emptyDescription: pageProps.labels?.emptyDescription,
    emptyIcon: pageProps.labels?.emptyIcon,
    onRowClick: pageProps.onRowClick
  };

  const paginationProps = {
    dataTable,
    previousLabel: pageProps.labels?.previousLabel,
    nextLabel: pageProps.labels?.nextLabel,
    documentsLabel: pageProps.labels?.documentsLabel,
    documentsSingularLabel: pageProps.labels?.documentsSingularLabel
  };

  return (
    <div
      className={cn(
        'flex flex-col h-full w-full p-6 pt-0',
        pageProps.containerClassName
      )}
    >
      {pageProps.tabs && <DataTableTabs props={tabsProps} />}
      <div className='mt-4'>
        <DataTableActionBar props={actionBarProps} />
      </div>
      <div className="mt-6">
        <DataTableCore props={coreProps} />
      </div>
      <DataTablePagination props={paginationProps} />
    </div>
  );
}
