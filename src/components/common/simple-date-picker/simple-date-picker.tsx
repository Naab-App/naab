import * as React from 'react';

import { CalendarIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { useBreakpoint, useSimpleDatePicker } from '@/hooks/common';
import { cn, formatDate } from '@/utils/common';

import { CalendarContent } from './calendar-content';

interface SimpleDatePickerProps {
  label?: string;
  value: Date | null;
  onChange: (date: Date | null) => void;
}

export function SimpleDatePicker(props: SimpleDatePickerProps) {
  const { t, i18n } = useTranslation();
  const { isMobile } = useBreakpoint();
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

  const triggerButton = (
    <Button
      variant="outline"
      className={cn(
        'h-9 gap-2 px-3 font-normal w-full justify-start',
        props.value ? 'text-text-primary' : 'text-text-tertiary'
      )}
      onClick={simpleDatePicker.openPicker}
    >
      <CalendarIcon className="size-4" />
      <span className="text-sm flex-1 text-start">{displayText}</span>
      {props.value && (
        <span
          role="button"
          tabIndex={0}
          onClick={simpleDatePicker.handleClear}
          onKeyDown={(e) => e.key === 'Enter' && simpleDatePicker.handleClear(e as never)}
          className="ms-1 rounded-full hover:bg-background-elevated p-0.5"
        >
          <XIcon className="size-3" weight="bold" />
        </span>
      )}
    </Button>
  );

  if (isMobile) {
    return (
      <>
        {triggerButton}
        <Sheet open={simpleDatePicker.isOpen} onOpenChange={simpleDatePicker.setIsOpen}>
          <SheetContent side="bottom" className="p-0 rounded-t-2xl" showCloseButton={false}>
            <SheetHeader className="px-4 py-3 border-b border-border-default">
              <SheetTitle className="text-base">
                {props.label || t('common.filters.date.selectDate')}
              </SheetTitle>
            </SheetHeader>
            <CalendarContent
              month={simpleDatePicker.month}
              selectedDate={props.value}
              onMonthChange={simpleDatePicker.setMonth}
              onDayClick={simpleDatePicker.handleDayClick}
            />
          </SheetContent>
        </Sheet>
      </>
    );
  }

  return (
    <Popover open={simpleDatePicker.isOpen} onOpenChange={simpleDatePicker.setIsOpen}>
      <PopoverTrigger asChild>
        {triggerButton}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start" sideOffset={4}>
        <CalendarContent
          month={simpleDatePicker.month}
          selectedDate={props.value}
          onMonthChange={simpleDatePicker.setMonth}
          onDayClick={simpleDatePicker.handleDayClick}
        />
      </PopoverContent>
    </Popover>
  );
}
