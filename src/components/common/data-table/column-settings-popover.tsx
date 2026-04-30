import { useState } from 'react';
import { SlidersHorizontalIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { ColumnSettingsContent } from './column-settings-content';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  usePopoverMode
} from '@/components/ui/popover';
import type { UseColumnSettingsReturn } from '@/hooks/common/use-column-settings';
import { cn } from '@/utils/common/cn';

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
  columnSettings: UseColumnSettingsReturn;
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
        <Button
          variant="outline"
          size="equal"
          className={cn(
            'relative max-md:px-3 transition-colors size-10',
            isOpen && 'border-primary/40 bg-background-elevated'
          )}
          aria-label={t('common.dataTable.columnSettings')}
        >
          <SlidersHorizontalIcon className="size-4.5 shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[calc(100vw-2rem)] p-0 overflow-hidden md:w-70"
      >
        <ColumnSettingsPopoverHeader />
        <ColumnSettingsContent columnSettings={props.columnSettings} />
      </PopoverContent>
    </Popover>
  );
}
