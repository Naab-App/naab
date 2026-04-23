import { Suspense, lazy, useState } from 'react';
import { SlidersHorizontalIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  usePopoverMode
} from '@/components/ui/popover';
import type { ColumnSettingsResultHook } from '@/hooks/common/column-settings';
import { cn } from '@/utils/common/cn';

const LazyColumnSettingsContent = lazy(() =>
  import('./column-settings-content').then((module) => ({
    default: module.ColumnSettingsContent
  }))
);

function ColumnSettingsPopoverHeader() {
  const { t } = useTranslation();
  const isDrawer = usePopoverMode() === 'drawer';

  if (isDrawer) {
    return null;
  }

  return (
    <div className="md:hidden px-4 py-3 border-b border-border-default">
      <span className="text-base font-semibold text-text-primary">
        {t('common.dataTable.columnSettings')}
      </span>
    </div>
  );
}

interface ColumnSettingsPopoverProps {
  columnSettings: ColumnSettingsResultHook;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ColumnSettingsPopover(props: ColumnSettingsPopoverProps) {
  const { t } = useTranslation();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = props.open !== undefined;
  const isOpen = isControlled ? props.open : internalOpen;

  const handleOpenChange = (open: boolean) => {
    if (!isControlled) {
      setInternalOpen(open);
    }
    props.onOpenChange?.(open);
  };

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <IconButton
          variant="outline"
          size="equal"
          className={cn(
            'relative max-md:px-3 transition-colors size-10',
            isOpen && 'border-primary/40 bg-background-elevated'
          )}
          aria-label={t('common.dataTable.columnSettings')}
          tooltip={t('common.dataTable.columnSettings')}
          icon={<SlidersHorizontalIcon className="size-4.5 shrink-0" />}
        />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[calc(100vw-2rem)] p-0 overflow-hidden md:w-70"
      >
        <ColumnSettingsPopoverHeader />
        {isOpen ? (
          <Suspense fallback={<div className="h-40" />}>
            <LazyColumnSettingsContent columnSettings={props.columnSettings} />
          </Suspense>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
