import type { CalendarPickerModel } from '@/@types/common/components/date-time-picker/calendar-picker';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/utils/common/cn';

interface CalendarPickerProps {
  dateTimePicker: CalendarPickerModel;
  direction?: 'ltr' | 'rtl';
}

interface CalendarPickerDayProps {
  day: number;
  monthOffset: -1 | 0 | 1;
  dateTimePicker: CalendarPickerModel;
}

const WEEK_DAY_KEYS = ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'] as const;

function calendarDayClassName(
  selected: boolean,
  today: boolean,
  isOverflow: boolean
): string {
  const base =
    'size-8.5 flex flex-col items-center justify-center text-sm rounded-xl cursor-pointer';

  if (selected) {
    return cn(base, 'bg-primary text-primary-foreground font-medium shadow-sm');
  }
  if (isOverflow) {
    if (today) {
      return cn(
        base,
        'text-primary/50 font-medium hover:bg-secondary-hover ring-1 ring-primary/30 hover:ring-primary/50'
      );
    }

    return cn(
      base,
      'text-muted-foreground/50 hover:bg-secondary-hover hover:ring-1 hover:ring-primary hover:text-muted-foreground'
    );
  }
  if (today) {
    return cn(
      base,
      'text-primary font-medium hover:bg-secondary-hover ring-1 ring-primary/50 hover:ring-primary'
    );
  }

  return cn(
    base,
    'text-foreground hover:bg-secondary-hover hover:ring-1 hover:ring-primary'
  );
}

function CalendarPickerDay(props: CalendarPickerDayProps) {
  const picker = props.dateTimePicker;
  const isOverflow = props.monthOffset !== 0;
  const selected = picker.isSelectedDay(props.day, props.monthOffset);
  const today = picker.isToday(props.day, props.monthOffset);

  return (
    <button
      key={`${props.monthOffset}-${props.day}`}
      type="button"
      onClick={() =>
        picker.handleDateSelectWithOffset(props.day, props.monthOffset)
      }
      className={calendarDayClassName(selected, today, isOverflow)}
    >
      <span>{props.day}</span>
      {today && (
        <span
          className={cn(
            'w-1 h-1 rounded-xl -mt-0.5',
            selected
              ? 'bg-primary-foreground'
              : isOverflow
                ? 'bg-primary/50'
                : 'bg-primary'
          )}
        />
      )}
    </button>
  );
}

export function CalendarPicker(props: CalendarPickerProps) {
  const { t } = useTranslation();
  const isRtl = props.direction === 'rtl';
  const picker = props.dateTimePicker;

  return (
    <div className="p-4 pt-3">
      <div className="flex items-center justify-between mb-3">
        <span className="text-base font-semibold text-foreground ms-2">
          {picker.monthName}
        </span>
        <div className="flex items-center gap-x-1">
          <IconButton
            type="button"
            variant="ghost"
            size="iconXs"
            onClick={picker.prevMonth}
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
            onClick={picker.nextMonth}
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
        {picker.prevMonthTrailingDays.map((day) => (
          <CalendarPickerDay
            key={`prev-${day}`}
            day={day}
            monthOffset={-1}
            dateTimePicker={picker}
          />
        ))}
        {Array.from({ length: picker.daysInMonth }, (_, index) => {
          const day = index + 1;

          return (
            <CalendarPickerDay
              key={day}
              day={day}
              monthOffset={0}
              dateTimePicker={picker}
            />
          );
        })}
        {picker.nextMonthLeadingDays.map((day) => (
          <CalendarPickerDay
            key={`next-${day}`}
            day={day}
            monthOffset={1}
            dateTimePicker={picker}
          />
        ))}
      </div>
    </div>
  );
}
