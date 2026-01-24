import type { DataTableAction } from '@/@types/common/data-table';
import type {
  ActiveFilters,
  DataTableFiltersConfig
} from '@/@types/common/data-table-filters';
import type { Icon } from '@phosphor-icons/react';

import { DataTableFilters } from './data-table-filters';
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
  filtersConfig?: DataTableFiltersConfig;
  onFiltersChange?: (filters: ActiveFilters) => void;
}

export function DataTableActionBar<TData>(props: DataTableActionBarProps<TData>) {
  const entriesLabel = props.entriesLabel || 'entries';
  const EntriesIcon = props.entriesIcon;
  return (
    <div className="flex flex-col gap-2 md:gap-3">
      <div className="flex flex-row items-center justify-between gap-2 md:gap-3">
        <div className="flex items-center gap-2 md:gap-3">
          {EntriesIcon && (
            <div className="bg-background-elevated size-9 md:size-11 flex items-center justify-center rounded-lg shrink-0">
              <EntriesIcon
                className="size-5 md:size-6 text-text-secondary"
                weight="bold"
              />
            </div>
          )}
          <div className="flex items-center gap-x-1.5 text-sm md:text-sm text-text-tertiary">
            <p className="text-lg md:text-2xl font-semibold text-text-primary">
              {props.dataTable.totalRows}
            </p>
            <p className="mt-0.5">{entriesLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 md:gap-3">
          {props.filtersConfig ? (
            <DataTableFilters
              dataTable={props.dataTable}
              config={props.filtersConfig}
              onFiltersChange={props.onFiltersChange}
            />
          ) : (
            <DataTableSearch
              dataTable={props.dataTable}
              placeholder={props.searchPlaceholder}
              onSearchChange={props.onSearchChange}
            />
          )}
          {props.action && (
            <LimitedActionButton action={props.action} />
          )}
        </div>
      </div>
    </div>
  );
}
