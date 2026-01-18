import type { DataTableAction } from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';

import { DataTableSearch } from './data-table-search';
import { LimitedActionButton } from '@/components/common/limited-action-button';
import type { DataTableHook } from '@/hooks/common/data-table';

interface DataTableActionBarProps<TData> {
  dataTable: DataTableHook<TData>;
  action?: DataTableAction;
  entriesLabel?: string;
  entriesIcon?: Icon;
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
}

interface DataTableActionBarComponentProps<TData> {
  props: DataTableActionBarProps<TData>;
}

export function DataTableActionBar<TData>(
  props: DataTableActionBarComponentProps<TData>
) {
  const actionBarProps = props.props;
  const entriesLabel = actionBarProps.entriesLabel || 'entries';
  const EntriesIcon = actionBarProps.entriesIcon;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {EntriesIcon && (
          <div className="bg-background-elevated p-2 rounded-lg">
            <EntriesIcon
              className="size-5.5 text-text-secondary"
              weight="bold"
            />
          </div>
        )}
        <div className="flex items-center gap-x-1 text-sm text-text-tertiary">
          <p className="text-xl sm:text-2xl font-semibold text-text-primary">
            {actionBarProps.dataTable.totalRows}
          </p>
          <p className="mt-0.5">{entriesLabel}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <DataTableSearch
          props={{
            dataTable: actionBarProps.dataTable,
            placeholder: actionBarProps.searchPlaceholder,
            onSearchChange: actionBarProps.onSearchChange
          }}
        />
        {actionBarProps.action && (
          <LimitedActionButton action={actionBarProps.action} />
        )}
      </div>
    </div>
  );
}
