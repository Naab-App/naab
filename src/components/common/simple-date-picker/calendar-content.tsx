import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CalendarGrid } from '@/components/common/simple-date-picker/calendar-grid';
import { Button } from '@/components/ui/button';
import type { UseSimpleDatePickerHook } from '@/hooks/common/simple-date-picker';

interface CalendarContentProps {
  simpleDatePicker: UseSimpleDatePickerHook;
  selectedDate: Date | null;
}

export function CalendarContent(props: CalendarContentProps) {
  const { i18n } = useTranslation();
  const simpleDatePicker = props.simpleDatePicker;
  const selectedDate = props.selectedDate;
  const month = simpleDatePicker.month;
  const monthName = month.toLocaleString(i18n.language, {
    month: 'long',
    year: 'numeric'
  });

  const goToPrevMonth = () => {
    simpleDatePicker.setMonth(
      new Date(month.getFullYear(), month.getMonth() - 1, 1)
    );
  };

  const goToNextMonth = () => {
    simpleDatePicker.setMonth(
      new Date(month.getFullYear(), month.getMonth() + 1, 1)
    );
  };

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <Button
          type="button"
          variant="ghost"
          size="iconMd"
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
          size="iconMd"
          onClick={goToNextMonth}
        >
          <CaretRightIcon className="size-5 rtl:rotate-180" />
        </Button>
      </div>
      <CalendarGrid
        month={simpleDatePicker.month}
        selectedDate={selectedDate}
        onDayClick={simpleDatePicker.handleDayClick}
      />
    </div>
  );
}
