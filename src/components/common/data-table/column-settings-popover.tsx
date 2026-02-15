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

  return (
    <div
      className={cn(
        'md:hidden px-4 border-b border-border-default',
        isDrawer ? 'pb-3 pt-0' : 'py-3'
      )}
    >
      <span className="text-base font-semibold text-text-primary">
        {t('common.dataTable.columnSettings')}
      </span>
    </div>
  );
}

interface ColumnSettingsPopoverProps {
  columnSettings: UseColumnSettingsReturn;
}

export function ColumnSettingsPopover(props: ColumnSettingsPopoverProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="equal"
          className={cn(
            'relative min-w-10 max-md:px-3 transition-colors size-9 md:size-10',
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
