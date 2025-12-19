import type { DataTableAction } from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';
import { FunnelIcon } from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import type { DataTableHook } from '@/hooks/common/data-table';

interface DataTableActionBarProps<TData> {
  dataTable: DataTableHook<TData>;
  action?: DataTableAction;
  entriesLabel?: string;
  entriesIcon?: Icon;
  filtersLabel?: string;
}

interface DataTableActionBarComponentProps<TData> {
  props: DataTableActionBarProps<TData>;
}

export function DataTableActionBar<TData>(
  props: DataTableActionBarComponentProps<TData>
) {
  const actionBarProps = props.props;
  const entriesLabel = actionBarProps.entriesLabel || 'entries';
  const filtersLabel = actionBarProps.filtersLabel || 'Filters';
  const EntriesIcon = actionBarProps.entriesIcon;

  return (
    <div className="flex items-center justify-between">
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
          <p className="text-2xl font-semibold text-text-primary">
            {actionBarProps.dataTable.totalRows}
          </p>
          <p className="mt-0.5">{entriesLabel}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="lgp"
          prefixIcon={FunnelIcon}
          prefixIconProps={{ weight: 'regular', className: 'size-4' }}
        >
          {filtersLabel}
        </Button>
        {actionBarProps.action && (
          <Button
            variant="primary"
            size="lgp"
            onClick={actionBarProps.action.onClick}
            prefixIcon={actionBarProps.action.icon}
            prefixIconProps={{ weight: 'regular', className: 'size-5' }}
          >
            {actionBarProps.action.label}
          </Button>
        )}
      </div>
    </div>
  );
}
