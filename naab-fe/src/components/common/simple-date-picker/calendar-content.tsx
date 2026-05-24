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

const CARET_ICON_PROPS = {
  weight: 'regular' as const,
  className: 'size-4 rtl:rotate-180'
};

export function CalendarContent(props: CalendarContentProps) {
  const { t, i18n } = useTranslation();
  const simpleDatePicker = props.simpleDatePicker;
  const month = simpleDatePicker.month;
  const monthName = month.toLocaleString(i18n.language, {
    month: 'long',
    year: 'numeric',
    ...withLatinNumeralsIfArabic(i18n.language)
  });
  const today = new Date();
  const isTodaySelected =
    props.selectedDate?.toDateString() === today.toDateString();
  const isViewingTodayMonth =
    month.getFullYear() === today.getFullYear() &&
    month.getMonth() === today.getMonth();
  const shiftMonth = (delta: number) => {
    simpleDatePicker.setMonth(
      new Date(month.getFullYear(), month.getMonth() + delta, 1)
    );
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
            onClick={() => simpleDatePicker.handleDayClick(new Date())}
            disabled={isViewingTodayMonth && isTodaySelected}
            className="h-7 px-2 text-xs font-medium text-text-secondary hover:text-text-primary"
          >
            {t('common.dateTimePicker.today')}
          </Button>
          <IconButton
            type="button"
            variant="ghost"
            size="iconXs"
            onClick={() => shiftMonth(-1)}
            icon={CaretLeftIcon}
            iconProps={CARET_ICON_PROPS}
            tooltip={t('common.tooltips.previousMonth')}
          />
          <IconButton
            type="button"
            variant="ghost"
            size="iconXs"
            onClick={() => shiftMonth(1)}
            icon={CaretRightIcon}
            iconProps={CARET_ICON_PROPS}
            tooltip={t('common.tooltips.nextMonth')}
          />
        </div>
      </div>
      <CalendarGrid
        month={month}
        selectedDate={props.selectedDate}
        onDayClick={simpleDatePicker.handleDayClick}
      />
    </div>
  );
}
