import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/common/cn';
import { getMonthGridDays } from '@/utils/common/month-grid';

interface CalendarGridProps {
  month: Date;
  selectedDate: Date | null;
  onDayClick: (date: Date) => void;
}

const WEEK_DAY_KEYS = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat'
] as const;

const DAY_BASE =
  'aspect-square w-full flex items-center justify-center text-sm cursor-pointer rounded-md transition-colors tabular-nums select-none';

function calendarGridDayClassName(
  selected: boolean,
  today: boolean,
  isOtherMonth: boolean
): string {
  if (selected) {
    return cn(
      DAY_BASE,
      'bg-primary text-primary-foreground font-semibold hover:bg-primary'
    );
  }
  if (isOtherMonth) {
    return cn(
      DAY_BASE,
      'text-text-tertiary/50 font-normal hover:bg-background-elevated'
    );
  }
  if (today) {
    return cn(
      DAY_BASE,
      'text-primary font-semibold ring-1 ring-inset ring-primary/40 hover:bg-primary/10'
    );
  }

  return cn(
    DAY_BASE,
    'text-text-primary font-normal hover:bg-background-elevated'
  );
}

export function CalendarGrid(props: CalendarGridProps) {
  const { t } = useTranslation();
  const grid = getMonthGridDays(props.month);
  const todayKey = new Date().toDateString();
  const selectedKey = props.selectedDate?.toDateString() ?? null;
  const cells = [
    ...grid.prevMonthTrailingDays.map((day) => ({
      day,
      monthOffset: -1 as const,
      key: `prev-${day}`
    })),
    ...grid.currentMonthDays.map((day) => ({
      day,
      monthOffset: 0 as const,
      key: String(day)
    })),
    ...grid.nextMonthLeadingDays.map((day) => ({
      day,
      monthOffset: 1 as const,
      key: `next-${day}`
    }))
  ];

  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-7">
        {WEEK_DAY_KEYS.map((dayKey) => (
          <div
            key={dayKey}
            className="flex h-7 items-center justify-center text-[11px] font-medium text-text-tertiary"
          >
            {t(`common.dateTimePicker.weekDays.${dayKey}`)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((cell) => {
          const date = new Date(
            props.month.getFullYear(),
            props.month.getMonth() + cell.monthOffset,
            cell.day
          );
          const dateKey = date.toDateString();

          return (
            <button
              key={cell.key}
              type="button"
              onClick={() => props.onDayClick(date)}
              className={calendarGridDayClassName(
                selectedKey === dateKey,
                todayKey === dateKey,
                cell.monthOffset !== 0
              )}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
