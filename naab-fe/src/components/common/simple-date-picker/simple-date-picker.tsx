import * as React from 'react';
import { CalendarIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CalendarContent } from '@/components/common/simple-date-picker/calendar-content';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { useSimpleDatePicker } from '@/hooks/common/simple-date-picker';
import { cn } from '@/utils/common/cn';
import { formatDate } from '@/utils/common/date-format';

interface SimpleDatePickerProps {
  label?: string;
  value: Date | null;
  onChange: (date: Date | null) => void;
}

export function SimpleDatePicker(props: SimpleDatePickerProps) {
  const { t, i18n } = useTranslation();
  const simpleDatePicker = useSimpleDatePicker({
    value: props.value,
    onChange: props.onChange
  });

  const displayText = React.useMemo(() => {
    if (props.value) {
      return formatDate(i18n.language, props.value);
    }

    return props.label || t('common.filters.date.selectDate');
  }, [props.value, props.label, i18n.language, t]);

  return (
    <Popover
      open={simpleDatePicker.isOpen}
      onOpenChange={simpleDatePicker.setIsOpen}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'h-9 gap-2 px-3 font-normal w-full justify-start',
            props.value ? 'text-text-primary' : 'text-text-tertiary'
          )}
        >
          <CalendarIcon className="size-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate text-start text-sm">
            {displayText}
          </span>
          {props.value && (
            <span
              role="button"
              tabIndex={0}
              onClick={simpleDatePicker.handleClear}
              onKeyDown={(e) =>
                e.key === 'Enter' && simpleDatePicker.handleClear(e)
              }
              className="ms-1 shrink-0 rounded-full hover:bg-background-elevated p-0.5"
            >
              <XIcon className="size-3" weight="bold" />
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0 duration-100 sm:w-[260px]"
        align="start"
        sideOffset={4}
      >
        <div className="px-4 py-3 border-b border-border-default md:hidden">
          <h3 className="text-base font-semibold text-foreground">
            {props.label || t('common.filters.date.selectDate')}
          </h3>
        </div>
        <CalendarContent
          simpleDatePicker={simpleDatePicker}
          selectedDate={props.value}
        />
      </PopoverContent>
    </Popover>
  );
}
