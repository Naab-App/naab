import type { DateTimePickerCalendarModel } from '@/@types/common/components/date-time-picker/date-time-picker-calendar-model';
import { cn } from '@/utils/common/cn';

type MonthOffset = -1 | 0 | 1;

interface CalendarDayButtonProps {
  day: number;
  monthOffset: MonthOffset;
  dateTimePicker: DateTimePickerCalendarModel;
  disabled?: boolean;
}

export function CalendarDayButton(props: CalendarDayButtonProps) {
  const selected = props.dateTimePicker.isSelectedDay(
    props.day,
    props.monthOffset === 0 ? undefined : props.monthOffset
  );
  const today = props.dateTimePicker.isToday(
    props.day,
    props.monthOffset === 0 ? undefined : props.monthOffset
  );
  const isAdjacentMonth = props.monthOffset !== 0;

  const handleClick = () => {
    if (props.monthOffset === 0) {
      props.dateTimePicker.handleDateSelect(props.day);

      return;
    }

    props.dateTimePicker.handleDateSelectWithOffset(
      props.day,
      props.monthOffset
    );
  };

  return (
    <button
      type="button"
      disabled={props.disabled}
      onClick={handleClick}
      className={cn(
        'size-8.5 flex flex-col items-center justify-center text-sm rounded-xl',
        props.disabled
          ? 'cursor-not-allowed text-muted-foreground/25 pointer-events-none'
          : 'cursor-pointer',
        !props.disabled &&
          (selected
            ? 'bg-primary text-primary-foreground font-medium shadow-sm'
            : today
              ? isAdjacentMonth
                ? 'text-primary/50 font-medium hover:bg-secondary-hover ring-1 ring-primary/30 hover:ring-primary/50'
                : 'text-primary font-medium hover:bg-secondary-hover ring-1 ring-primary/50 hover:ring-primary'
              : isAdjacentMonth
                ? 'text-muted-foreground/50 hover:bg-secondary-hover hover:ring-1 hover:ring-primary hover:text-muted-foreground'
                : 'text-foreground hover:bg-secondary-hover hover:ring-1 hover:ring-primary')
      )}
    >
      <span>{props.day}</span>
      {today && (
        <span
          className={cn(
            'w-1 h-1 rounded-xl -mt-0.5',
            selected
              ? 'bg-primary-foreground'
              : isAdjacentMonth
                ? 'bg-primary/50'
                : 'bg-primary'
          )}
        />
      )}
    </button>
  );
}
