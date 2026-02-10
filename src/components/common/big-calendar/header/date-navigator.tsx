import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { rangeText } from '@/utils/common/big-calendar';

import { useCalendarContext } from '../calendar-context';

export function DateNavigator() {
  const calendar = useCalendarContext();
  const { t, i18n } = useTranslation();

  const locale = i18n.language === 'ar' ? ar : enUS;

  return (
    <div className="flex flex-col gap-y-6.5">
      <div className="flex items-center gap-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="equal"
                  className="size-10 xl:border-transparent xl:bg-transparent xl:hover:bg-secondary xl:active:bg-secondary-active"
                  onClick={calendar.goToPrevious}
                  aria-label={t('common.tooltips.previous')}
                />
              }
            >
              <CaretLeftIcon className="size-5 md:size-6 text-text-tertiary rtl:rotate-180" />
            </TooltipTrigger>
            <TooltipContent>{t('common.tooltips.previous')}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <p className="text-base md:text-lg font-medium text-text-primary min-w-25 text-center">
          {rangeText(
            calendar.view,
            calendar.selectedDate,
            calendar.weekStartsOn,
            locale,
            calendar.rangeDays
          )}
        </p>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="equal"
                  className="size-10 xl:border-transparent xl:bg-transparent xl:hover:bg-secondary xl:active:bg-secondary-active"
                  onClick={calendar.goToNext}
                  aria-label={t('common.tooltips.next')}
                />
              }
            >
              <CaretRightIcon className="size-5 md:size-6 text-text-tertiary rtl:rotate-180" />
            </TooltipTrigger>
            <TooltipContent>{t('common.tooltips.next')}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}
