import type { CalendarPickerProps } from '@/@types/common/components/date-time-picker/calendar-picker';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CalendarDayButton } from '@/components/common/date-time-picker/calendar-day-button';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/utils/common/cn';

const WEEK_DAY_KEYS = ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'] as const;

export function CalendarPicker(props: CalendarPickerProps) {
  const { t } = useTranslation();
  const isRtl = props.direction === 'rtl';
  const lockYear = props.lockYear;
  const monthLabel = props.monthHeaderLabel ?? props.dateTimePicker.monthName;
  const disablePrevMonthOverflow =
    lockYear !== undefined &&
    props.dateTimePicker.currentMonth.getMonth() === 0;
  const disableNextMonthOverflow =
    lockYear !== undefined &&
    props.dateTimePicker.currentMonth.getMonth() === 11;

  return (
    <div className="p-4 pt-3">
      <div className="flex items-center justify-between mb-3">
        <span className="text-base font-semibold text-foreground ms-2">
          {monthLabel}
        </span>
        <div className="flex items-center gap-x-1">
          <IconButton
            type="button"
            variant="ghost"
            size="iconXs"
            onClick={props.dateTimePicker.prevMonth}
            icon={CaretLeftIcon}
            iconProps={{
              weight: 'regular',
              className: cn('w-4 h-4', isRtl && 'rotate-180')
            }}
            tooltip={t('common.tooltips.previousMonth')}
          />
          <IconButton
            type="button"
            variant="ghost"
            size="iconXs"
            onClick={props.dateTimePicker.nextMonth}
            icon={CaretRightIcon}
            iconProps={{
              weight: 'regular',
              className: cn('w-4 h-4', isRtl && 'rotate-180')
            }}
            tooltip={t('common.tooltips.nextMonth')}
          />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 mb-2">
        {WEEK_DAY_KEYS.map((dayKey) => (
          <div
            key={dayKey}
            className="w-9 h-6 flex items-center justify-center text-sm font-medium text-muted-foreground"
          >
            {t(`common.dateTimePicker.weekDays.${dayKey}`)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {props.dateTimePicker.prevMonthTrailingDays.map((day) => (
          <CalendarDayButton
            key={`prev-${day}`}
            day={day}
            monthOffset={-1}
            dateTimePicker={props.dateTimePicker}
            disabled={disablePrevMonthOverflow}
          />
        ))}
        {Array.from({ length: props.dateTimePicker.daysInMonth }).map(
          (_, index) => (
            <CalendarDayButton
              key={index + 1}
              day={index + 1}
              monthOffset={0}
              dateTimePicker={props.dateTimePicker}
            />
          )
        )}
        {props.dateTimePicker.nextMonthLeadingDays.map((day) => (
          <CalendarDayButton
            key={`next-${day}`}
            day={day}
            monthOffset={1}
            dateTimePicker={props.dateTimePicker}
            disabled={disableNextMonthOverflow}
          />
        ))}
      </div>
    </div>
  );
}
