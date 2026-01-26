import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';

import { CalendarGrid } from './calendar-grid';

interface CalendarContentProps {
  month: Date;
  selectedDate: Date | null;
  onMonthChange: (month: Date) => void;
  onDayClick: (date: Date) => void;
}

export function CalendarContent(props: CalendarContentProps) {
  const { i18n } = useTranslation();
  const month = props.month;
  const monthName = month.toLocaleString(i18n.language, {
    month: 'long',
    year: 'numeric'
  });

  const goToPrevMonth = () => {
    props.onMonthChange(new Date(month.getFullYear(), month.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    props.onMonthChange(new Date(month.getFullYear(), month.getMonth() + 1, 1));
  };

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <Button
          type="button"
          variant="ghost"
          size="equal"
          className="size-9"
          onClick={goToPrevMonth}
        >
          <CaretLeftIcon className="size-5 rtl:rotate-180" />
        </Button>
        <span className="text-base font-medium text-text-primary">
          {monthName}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="equal"
          className="size-9"
          onClick={goToNextMonth}
        >
          <CaretRightIcon className="size-5 rtl:rotate-180" />
        </Button>
      </div>
      <CalendarGrid
        month={props.month}
        selectedDate={props.selectedDate}
        onDayClick={props.onDayClick}
      />
    </div>
  );
}
