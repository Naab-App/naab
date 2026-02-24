import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { IconButton } from '@/components/ui/icon-button';
import { rangeText } from '@/utils/common/big-calendar';

export function DateNavigator() {
  const calendar = useCalendarContext();
  const { t, i18n } = useTranslation();

  const locale = i18n.language === 'ar' ? ar : enUS;

  return (
    <div className="flex flex-col gap-y-6.5">
      <div className="flex items-center">
        <IconButton
          variant="outline"
          size="equal"
          icon={CaretLeftIcon}
          iconProps={{
            className: 'size-5 md:size-6 text-text-tertiary rtl:rotate-180',
            weight: 'regular'
          }}
          tooltip={t('common.tooltips.previous')}
          className="size-9 md:size-10 xl:border-transparent xl:bg-transparent xl:hover:bg-secondary xl:active:bg-secondary-active"
          onClick={calendar.goToPrevious}
        />
        <span className="text-base md:text-lg font-medium text-text-primary min-w-25 text-center px-2">
          {rangeText(
            calendar.view,
            calendar.selectedDate,
            calendar.weekStartsOn,
            locale,
            calendar.rangeDays
          )}
        </span>
        <IconButton
          variant="outline"
          size="equal"
          icon={CaretRightIcon}
          iconProps={{
            className: 'size-5 md:size-6 text-text-tertiary rtl:rotate-180',
            weight: 'regular'
          }}
          tooltip={t('common.tooltips.next')}
          className="size-9 md:size-10 xl:border-transparent xl:bg-transparent xl:hover:bg-secondary xl:active:bg-secondary-active"
          onClick={calendar.goToNext}
        />
      </div>
    </div>
  );
}
