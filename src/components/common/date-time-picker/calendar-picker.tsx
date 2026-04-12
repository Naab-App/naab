import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import type { UseAgePickerReturn } from '@/hooks/common/use-age-picker';
import type { UseDateTimePickerReturn } from '@/hooks/common/date-time-picker';
import { cn } from '@/utils/common/cn';

type CalendarPickerModel = UseDateTimePickerReturn | UseAgePickerReturn;

interface CalendarPickerProps {
  dateTimePicker: CalendarPickerModel;
  direction?: 'ltr' | 'rtl';
  lockYear?: number;
  monthHeaderLabel?: string;
}

const WEEK_DAY_KEYS = ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'] as const;

export function CalendarPicker(props: CalendarPickerProps) {
  const { t } = useTranslation();
  const isRtl = props.direction === 'rtl';
  const lockYear = props.lockYear;
  const monthLabel =
    props.monthHeaderLabel ?? props.dateTimePicker.monthName;
  const disablePrevMonthOverflow =
    lockYear !== undefined && props.dateTimePicker.currentMonth.getMonth() === 0;
  const disableNextMonthOverflow =
    lockYear !== undefined && props.dateTimePicker.currentMonth.getMonth() === 11;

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
        {props.dateTimePicker.prevMonthTrailingDays.map((day) => {
          const selected = props.dateTimePicker.isSelectedDay(day, -1);
          const today = props.dateTimePicker.isToday(day, -1);
          const disabled = disablePrevMonthOverflow;

          return (
            <button
              key={`prev-${day}`}
              type="button"
              disabled={disabled}
              onClick={() =>
                props.dateTimePicker.handleDateSelectWithOffset(day, -1)
              }
              className={cn(
                'size-8.5 flex flex-col items-center justify-center text-sm rounded-xl',
                disabled
                  ? 'cursor-not-allowed text-muted-foreground/25 pointer-events-none'
                  : 'cursor-pointer',
                !disabled &&
                  (selected
                    ? 'bg-primary text-primary-foreground font-medium shadow-sm'
                    : today
                      ? 'text-primary/50 font-medium hover:bg-secondary-hover ring-1 ring-primary/30 hover:ring-primary/50'
                      : 'text-muted-foreground/50 hover:bg-secondary-hover hover:ring-1 hover:ring-primary hover:text-muted-foreground')
              )}
            >
              <span>{day}</span>
              {today && (
                <span
                  className={cn(
                    'w-1 h-1 rounded-xl -mt-0.5',
                    selected ? 'bg-primary-foreground' : 'bg-primary/50'
                  )}
                />
              )}
            </button>
          );
        })}
        {Array.from({ length: props.dateTimePicker.daysInMonth }).map(
          (_, i) => {
            const day = i + 1;
            const selected = props.dateTimePicker.isSelectedDay(day);
            const today = props.dateTimePicker.isToday(day);

            return (
              <button
                key={day}
                type="button"
                onClick={() => props.dateTimePicker.handleDateSelect(day)}
                className={cn(
                  'size-8.5 flex flex-col items-center justify-center text-sm rounded-xl cursor-pointer',
                  selected
                    ? 'bg-primary text-primary-foreground font-medium shadow-sm'
                    : today
                      ? 'text-primary font-medium hover:bg-secondary-hover ring-1 ring-primary/50 hover:ring-primary'
                      : 'text-foreground hover:bg-secondary-hover hover:ring-1 hover:ring-primary'
                )}
              >
                <span>{day}</span>
                {today && (
                  <span
                    className={cn(
                      'w-1 h-1 rounded-xl -mt-0.5',
                      selected ? 'bg-primary-foreground' : 'bg-primary'
                    )}
                  />
                )}
              </button>
            );
          }
        )}
        {props.dateTimePicker.nextMonthLeadingDays.map((day) => {
          const selected = props.dateTimePicker.isSelectedDay(day, 1);
          const today = props.dateTimePicker.isToday(day, 1);
          const disabled = disableNextMonthOverflow;

          return (
            <button
              key={`next-${day}`}
              type="button"
              disabled={disabled}
              onClick={() =>
                props.dateTimePicker.handleDateSelectWithOffset(day, 1)
              }
              className={cn(
                'size-8.5 flex flex-col items-center justify-center text-sm rounded-xl',
                disabled
                  ? 'cursor-not-allowed text-muted-foreground/25 pointer-events-none'
                  : 'cursor-pointer',
                !disabled &&
                  (selected
                    ? 'bg-primary text-primary-foreground font-medium shadow-sm'
                    : today
                      ? 'text-primary/50 font-medium hover:bg-secondary-hover ring-1 ring-primary/30 hover:ring-primary/50'
                      : 'text-muted-foreground/50 hover:bg-secondary-hover hover:ring-1 hover:ring-primary hover:text-muted-foreground')
              )}
            >
              <span>{day}</span>
              {today && (
                <span
                  className={cn(
                    'w-1 h-1 rounded-xl -mt-0.5',
                    selected ? 'bg-primary-foreground' : 'bg-primary/50'
                  )}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
