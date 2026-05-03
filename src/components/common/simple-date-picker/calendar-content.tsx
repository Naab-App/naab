import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CalendarGrid } from '@/components/common/simple-date-picker/calendar-grid';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import type { UseSimpleDatePickerHook } from '@/hooks/common/simple-date-picker';
import { withLatinNumeralsIfArabic } from '@/utils/common/date-format';

interface CalendarContentProps {
  simpleDatePicker: UseSimpleDatePickerHook;
  selectedDate: Date | null;
}

export function CalendarContent(props: CalendarContentProps) {
  const { t, i18n } = useTranslation();
  const simpleDatePicker = props.simpleDatePicker;
  const selectedDate = props.selectedDate;
  const month = simpleDatePicker.month;
  const monthName = month.toLocaleString(i18n.language, {
    month: 'long',
    year: 'numeric',
    ...withLatinNumeralsIfArabic(i18n.language)
  });
  const today = new Date();
  const isViewingTodayMonth =
    today.getFullYear() === month.getFullYear() &&
    today.getMonth() === month.getMonth();
  const isTodaySelected =
    selectedDate?.toDateString() === today.toDateString();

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

  const goToToday = () => {
    simpleDatePicker.handleDayClick(new Date());
  };

  return (
    <div className="flex flex-col p-2">
      <div className="mb-1 flex items-center justify-between gap-1 ps-1">
        <span className="text-sm font-semibold text-text-primary tabular-nums">
          {monthName}
        </span>
        <div className="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={goToToday}
            disabled={isViewingTodayMonth && isTodaySelected}
            className="h-7 px-2 text-xs font-medium text-text-secondary hover:text-text-primary"
          >
            {t('common.dateTimePicker.today')}
          </Button>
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
      </div>
      <CalendarGrid
        month={simpleDatePicker.month}
        selectedDate={selectedDate}
        onDayClick={simpleDatePicker.handleDayClick}
      />
    </div>
  );
}
