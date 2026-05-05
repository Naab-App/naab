import * as React from 'react';
import type { DateRange } from '@/@types/common/data-table-filters';
import {
  CalendarIcon,
  CaretLeftIcon,
  CaretRightIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CalendarMonth } from '@/components/common/compact-date-range-picker/calendar-month';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { cn } from '@/utils/common/cn';
import { formatDate } from '@/utils/common/date-format';

interface CompactDateRangePickerProps {
  label?: string;
  value: DateRange;
  onChange: (range: DateRange) => void;
}

export function CompactDateRangePicker(props: CompactDateRangePickerProps) {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = React.useState(false);
  const [leftMonth, setLeftMonth] = React.useState(() => new Date());
  const [selectingTo, setSelectingTo] = React.useState(false);
  const [tempFrom, setTempFrom] = React.useState<Date | null>(
    props.value.from ?? null
  );
  const [tempTo, setTempTo] = React.useState<Date | null>(
    props.value.to ?? null
  );
  const rightMonth = React.useMemo(() => {
    return new Date(leftMonth.getFullYear(), leftMonth.getMonth() + 1, 1);
  }, [leftMonth]);
  React.useEffect(() => {
    if (isOpen) {
      setTempFrom(props.value.from ?? null);
      setTempTo(props.value.to ?? null);
      setSelectingTo(Boolean(props.value.from && !props.value.to));
      if (props.value.from) {
        setLeftMonth(
          new Date(
            props.value.from.getFullYear(),
            props.value.from.getMonth(),
            1
          )
        );
      } else {
        setLeftMonth(
          new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        );
      }
    }
  }, [isOpen, props.value.from, props.value.to]);
  const goToPrevMonth = () => {
    setLeftMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
    );
  };
  const goToNextMonth = () => {
    setLeftMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
    );
  };
  const handleDayClick = (_day: number, clickedDate: Date) => {
    if (!selectingTo || !tempFrom) {
      setTempFrom(clickedDate);
      setTempTo(null);
      setSelectingTo(true);
    } else {
      const from = clickedDate < tempFrom ? clickedDate : tempFrom;
      const to = clickedDate < tempFrom ? tempFrom : clickedDate;
      setTempFrom(from);
      setTempTo(to);
      setSelectingTo(false);
      props.onChange({ from, to });
      setIsOpen(false);
    }
  };
  const handleClear = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    setTempFrom(null);
    setTempTo(null);
    setSelectingTo(false);
    props.onChange({ from: null, to: null });
  };
  const hasValue = props.value.from || props.value.to;
  const displayText = React.useMemo(() => {
    if (props.value.from && props.value.to) {
      return `${formatDate(i18n.language, props.value.from)} - ${formatDate(i18n.language, props.value.to)}`;
    }
    if (props.value.from) {
      return formatDate(i18n.language, props.value.from);
    }

    return props.label || t('common.filters.dateRange.selectRange');
  }, [props.value, props.label, i18n.language, t]);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'h-9 gap-2 px-3 font-normal',
            hasValue ? 'text-text-primary' : 'text-text-tertiary'
          )}
        >
          <CalendarIcon className="size-4 shrink-0" />
          <span className="min-w-0 truncate text-sm">{displayText}</span>
          {hasValue && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              onKeyDown={(e) => e.key === 'Enter' && handleClear(e)}
              className="ms-1 shrink-0 rounded-full hover:bg-background-elevated p-0.5"
            >
              <XIcon className="size-3" weight="bold" />
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[calc(100vw-2rem)] sm:w-auto p-0"
        align="start"
        sideOffset={4}
      >
        <div className="p-3">
          <div className="flex items-center gap-2">
            <IconButton
              type="button"
              variant="ghost"
              size="iconXs"
              onClick={goToPrevMonth}
              icon={CaretLeftIcon}
              iconProps={{
                weight: 'regular',
                className: 'size-4 rtl:rotate-180'
              }}
              tooltip={t('common.tooltips.previousMonth')}
            />
            <div className="flex flex-col sm:flex-row gap-4 flex-1">
              <CalendarMonth
                month={leftMonth}
                tempFrom={tempFrom}
                tempTo={tempTo}
                onDayClick={handleDayClick}
              />
              <div className="hidden sm:block w-px bg-border-default" />
              <div className="sm:hidden h-px bg-border-default" />
              <CalendarMonth
                month={rightMonth}
                tempFrom={tempFrom}
                tempTo={tempTo}
                onDayClick={handleDayClick}
              />
            </div>
            <IconButton
              type="button"
              variant="ghost"
              size="iconXs"
              onClick={goToNextMonth}
              icon={CaretRightIcon}
              iconProps={{
                weight: 'regular',
                className: 'size-4 rtl:rotate-180'
              }}
              tooltip={t('common.tooltips.nextMonth')}
            />
          </div>
          {selectingTo && tempFrom && (
            <div className="mt-2 text-xs text-text-secondary text-center">
              {t('common.filters.dateRange.selectEndDate')}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
