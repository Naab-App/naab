import { useCallback, useRef, useState } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { DateTimePicker } from '@/components/common/date-time-picker/date-time-picker';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { rangeText } from '@/utils/common/big-calendar';

export function DateNavigator() {
  const calendar = useCalendarContext();
  const { t, i18n } = useTranslation();
  const [pickerOpen, setPickerOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const locale = i18n.language === 'ar' ? ar : enUS;

  const handleDateChange = useCallback(
    (date: Date | null) => {
      if (date) {
        calendar.setSelectedDate(date);
      }
    },
    [calendar.setSelectedDate]
  );

  return (
    <div className="flex flex-col gap-y-6.5">
      <div className="flex items-center gap-2">
        <IconButton
          variant="outline"
          size="equal"
          icon={CaretLeftIcon}
          iconProps={{
            className: 'size-5 md:size-6 text-text-tertiary rtl:rotate-180',
            weight: 'regular'
          }}
          tooltip={t('common.tooltips.previous')}
          className="size-10 xl:border-transparent xl:bg-transparent xl:hover:bg-secondary xl:active:bg-secondary-active"
          onClick={calendar.goToPrevious}
        />
        <Button
          ref={triggerRef}
          variant="ghost"
          size="sm"
          onClick={() => setPickerOpen(true)}
          className="text-base md:text-lg font-medium text-text-primary min-w-25"
          aria-label={t('bigCalendar.goToDate')}
        >
          {rangeText(
            calendar.view,
            calendar.selectedDate,
            calendar.weekStartsOn,
            locale,
            calendar.rangeDays
          )}
        </Button>
        <DateTimePicker
          value={calendar.selectedDate}
          onChange={handleDateChange}
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          triggerRef={triggerRef}
          mode="date"
          showDuration={false}
        />
        <IconButton
          variant="outline"
          size="equal"
          icon={CaretRightIcon}
          iconProps={{
            className: 'size-5 md:size-6 text-text-tertiary rtl:rotate-180',
            weight: 'regular'
          }}
          tooltip={t('common.tooltips.next')}
          className="size-10 xl:border-transparent xl:bg-transparent xl:hover:bg-secondary xl:active:bg-secondary-active"
          onClick={calendar.goToNext}
        />
      </div>
    </div>
  );
}
