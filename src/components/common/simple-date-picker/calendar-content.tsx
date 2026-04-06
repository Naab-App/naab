import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CalendarGrid } from '@/components/common/simple-date-picker/calendar-grid';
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
        <IconButton
          type="button"
          variant="ghost"
          size="iconMd"
          onClick={goToPrevMonth}
          icon={CaretLeftIcon}
          iconProps={{ weight: 'regular', className: 'size-5 rtl:rotate-180' }}
          tooltip={t('common.tooltips.previousMonth')}
        />
        <span className="text-base font-medium text-text-primary">
          {monthName}
        </span>
        <IconButton
          type="button"
          variant="ghost"
          size="iconMd"
          onClick={goToNextMonth}
          icon={CaretRightIcon}
          iconProps={{ weight: 'regular', className: 'size-5 rtl:rotate-180' }}
          tooltip={t('common.tooltips.nextMonth')}
        />
      </div>
      <CalendarGrid
        month={simpleDatePicker.month}
        selectedDate={selectedDate}
        onDayClick={simpleDatePicker.handleDayClick}
      />
    </div>
  );
}
