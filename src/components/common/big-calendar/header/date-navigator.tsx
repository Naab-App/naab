import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { useCalendarContext } from '../calendar-context';
import { Button } from '@/components/ui/button';
import { rangeText } from '@/utils/common/big-calendar';

export function DateNavigator() {
  const calendar = useCalendarContext();
  const { i18n } = useTranslation();

  const locale = i18n.language === 'ar' ? ar : enUS;

  return (
    <div className="flex flex-col gap-y-6.5">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="equal" onClick={calendar.goToPrevious}>
          <CaretLeftIcon className="size-6 text-text-tertiary rtl:rotate-180" />
        </Button>
        <p className="text-lg text-text-primary">
          {rangeText(
            calendar.view,
            calendar.selectedDate,
            calendar.weekStartsOn,
            locale,
            calendar.rangeDays
          )}
        </p>
        <Button variant="ghost" size="equal" onClick={calendar.goToNext}>
          <CaretRightIcon className="size-6 text-text-tertiary rtl:rotate-180" />
        </Button>
      </div>
    </div>
  );
}
