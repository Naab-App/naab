import { TrashIcon, XIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { DataTableHook } from '@/hooks/common/data-table';

interface BulkAction<TData> {
  id: string;
  label: string;
  icon?: React.ElementType;
  variant?: 'default' | 'destructive';
  onClick: (selectedRows: TData[]) => void;
}

interface DataTableBulkActionsProps<TData> {
  dataTable: DataTableHook<TData>;
  actions?: BulkAction<TData>[];
  onDelete?: (selectedRows: TData[]) => void;
}

interface DataTableBulkActionsComponentProps<TData> {
  props: DataTableBulkActionsProps<TData>;
}

export function DataTableBulkActions<TData>(
  componentProps: DataTableBulkActionsComponentProps<TData>
) {
  const { t } = useTranslation();
  const props = componentProps.props;
  const selectedCount = props.dataTable.selectedCount;
  const selectedRows = props.dataTable.selectedRows.map((row) => row.original);
  const isVisible = selectedCount > 0;

  const handleClearSelection = () => {
    props.dataTable.handleSelectAll(false);
  };

  const handleDelete = () => {
    if (props.onDelete) {
      props.onDelete(selectedRows);
    }
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.98 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="flex items-center gap-3 rounded-xl border border-border-default bg-background-surface/80 backdrop-blur-sm px-4 py-2.5 shadow-lg"
        >
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center size-6 rounded-full bg-primary text-white text-xs font-semibold">
              {selectedCount}
            </div>
            <span className="text-sm font-medium text-text-secondary">
              {t('common.bulkActions.selected' as never, {
                count: selectedCount
              })}
            </span>
          </div>
          <div className="h-5 w-px bg-border-default" />
          <div className="flex items-center gap-2">
            {props.actions?.map((action) => {
              const ActionIcon = action.icon;
              return (
                <Button
                  key={action.id}
                  variant={
                    action.variant === 'destructive'
                      ? 'destructive'
                      : 'secondary'
                  }
                  size="sm"
                  onClick={() => action.onClick(selectedRows)}
                  className="gap-1.5"
                >
                  {ActionIcon && (
                    <ActionIcon className="size-4" weight="bold" />
                  )}
                  {action.label}
                </Button>
              );
            })}
            {props.onDelete && (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                className="gap-1.5"
              >
                <TrashIcon className="size-4" weight="bold" />
                {t('common.bulkActions.delete' as never)}
              </Button>
            )}
          </div>
          <div className="h-5 w-px bg-border-default" />
          <Button
            variant="ghost"
            size="equal"
            onClick={handleClearSelection}
            className="text-text-tertiary hover:text-text-primary"
          >
            <XIcon className="size-4" weight="bold" />
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export type { BulkAction };
