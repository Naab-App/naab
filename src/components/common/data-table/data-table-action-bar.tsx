import type { DataTableAction } from '@/@types/common/data-table';
import { TrashIcon, XIcon } from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { LimitedActionButton } from '@/components/common/limited-action-button';
import { Button } from '@/components/ui/button';
import type { DataTableHook } from '@/hooks/common/data-table';

interface DataTableActionBarProps<TData> {
  dataTable: DataTableHook<TData>;
  action?: DataTableAction;
  entriesLabel?: string;
  entriesIcon?: Icon;
  onBulkDelete?: (selectedRows: TData[]) => void;
}

interface DataTableActionBarComponentProps<TData> {
  props: DataTableActionBarProps<TData>;
}

export function DataTableActionBar<TData>(
  props: DataTableActionBarComponentProps<TData>
) {
  const { t } = useTranslation();
  const actionBarProps = props.props;
  const entriesLabel = actionBarProps.entriesLabel || 'entries';
  const EntriesIcon = actionBarProps.entriesIcon;
  const selectedCount = actionBarProps.dataTable.selectedCount;
  const hasSelection = selectedCount > 0;
  const selectedRows = actionBarProps.dataTable.selectedRows.map((row) => row.original);

  const handleClearSelection = () => {
    actionBarProps.dataTable.handleSelectAll(false);
  };

  const handleDelete = () => {
    if (actionBarProps.onBulkDelete) {
      actionBarProps.onBulkDelete(selectedRows);
    }
  };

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
        {hasSelection && (
          <div className="flex items-center gap-2 ms-2 ps-3 border-s border-border-default">
            <span className="text-sm text-text-secondary">
              {t('common.bulkActions.selected' as never, { count: selectedCount })}
            </span>
            <Button
              variant="ghost"
              size="equal"
              onClick={handleClearSelection}
              className="text-text-tertiary hover:text-text-primary size-7"
            >
              <XIcon className="size-4" weight="bold" />
            </Button>
          </div>
        )}
      </div>
      <div className="flex items-center gap-3">
        {hasSelection && actionBarProps.onBulkDelete && (
          <Button
            variant="destructive"
            size="lgp"
            onClick={handleDelete}
            prefixIcon={TrashIcon}
            prefixIconProps={{ weight: 'bold', className: 'size-4.5' }}
          >
            {t('common.bulkActions.delete' as never)}
          </Button>
        )}
        {actionBarProps.action && (
          <LimitedActionButton action={actionBarProps.action} />
        )}
      </div>
    </div>
  );
}
