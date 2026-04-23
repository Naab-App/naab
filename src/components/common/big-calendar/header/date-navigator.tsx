import { useMemo } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { CalendarContent } from '@/components/common/simple-date-picker/calendar-content';
import { IconButton } from '@/components/ui/icon-button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { BigCalendarResultHook } from '@/hooks/common/big-calendar';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { useSimpleDatePicker } from '@/hooks/common/simple-date-picker';
import { rangeText } from '@/utils/common/big-calendar';

export interface DateNavigatorProps {
  view: BigCalendarResultHook['view'];
  selectedDate: BigCalendarResultHook['selectedDate'];
  weekStartsOn: BigCalendarResultHook['weekStartsOn'];
  rangeDays: BigCalendarResultHook['rangeDays'];
  setSelectedDate: BigCalendarResultHook['setSelectedDate'];
  goToPrevious: BigCalendarResultHook['goToPrevious'];
  goToNext: BigCalendarResultHook['goToNext'];
}

export function DateNavigator(props: DateNavigatorProps) {
  const { t, i18n } = useTranslation();

  const locale = i18n.language === 'ar' ? ar : enUS;
  const currentRangeText = rangeText(
    props.view,
    props.selectedDate,
    props.weekStartsOn,
    locale,
    props.rangeDays
  );
  const showDatePicker = props.view === 'range' || props.view === 'doctor';
  const simpleDatePicker = useSimpleDatePicker({
    value: props.selectedDate,
    onChange: (date) => {
      props.setSelectedDate(date ?? undefined);
    }
  });
  const { bindPress } = useMouseImmediatePress();
  const previousPress = useMemo(
    () => bindPress(() => props.goToPrevious()),
    [bindPress, props.goToPrevious]
  );
  const nextPress = useMemo(
    () => bindPress(() => props.goToNext()),
    [bindPress, props.goToNext]
  );

  return (
    <div className="flex flex-col gap-y-6.5">
      <div className="flex items-center">
        <IconButton
          variant="outline"
          size="equal"
          icon={CaretLeftIcon}
          iconProps={{
            className: 'size-5 md:size-6 text-text-tertiary rtl:rotate-180',
            weight: 'regular'
          }}
          tooltip={t('common.tooltips.previous')}
          className="size-9 md:size-10 xl:border-transparent xl:bg-transparent xl:hover:bg-secondary xl:active:bg-secondary-active"
          onPointerDown={previousPress.onPointerDown}
          onPointerUp={previousPress.onPointerUp}
          onPointerCancel={previousPress.onPointerCancel}
          onClick={previousPress.onClick}
        />
        {showDatePicker ? (
          <Popover
            open={simpleDatePicker.isOpen}
            onOpenChange={simpleDatePicker.setIsOpen}
          >
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={t('common.filters.date.selectDate')}
                className="cursor-pointer inline-flex min-w-32 items-center justify-center rounded-lg px-2 py-1 text-base md:text-lg font-medium text-text-primary transition-colors hover:bg-background-elevated focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-default"
              >
                {currentRangeText}
              </button>
            </PopoverTrigger>
            <PopoverContent
              className="z-[100] w-auto p-0"
              align="center"
              sideOffset={6}
            >
              <CalendarContent
                simpleDatePicker={simpleDatePicker}
                selectedDate={props.selectedDate}
              />
            </PopoverContent>
          </Popover>
        ) : (
          <span className="text-base md:text-lg font-medium text-text-primary min-w-32 text-center">
            {currentRangeText}
          </span>
        )}
        <IconButton
          variant="outline"
          size="equal"
          icon={CaretRightIcon}
          iconProps={{
            className: 'size-5 md:size-6 text-text-tertiary rtl:rotate-180',
            weight: 'regular'
          }}
          tooltip={t('common.tooltips.next')}
          className="size-9 md:size-10 xl:border-transparent xl:bg-transparent xl:hover:bg-secondary xl:active:bg-secondary-active"
          onPointerDown={nextPress.onPointerDown}
          onPointerUp={nextPress.onPointerUp}
          onPointerCancel={nextPress.onPointerCancel}
          onClick={nextPress.onClick}
        />
      </div>
    </div>
  );
}
