import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { CalendarContent } from '@/components/common/simple-date-picker/calendar-content';
import { IconButton } from '@/components/ui/icon-button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { BigCalendarResultHook } from '@/hooks/common/big-calendar';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { useSimpleDatePicker } from '@/hooks/common/simple-date-picker';
import { rangeText } from '@/utils/common/big-calendar';
import { cn } from '@/utils/common/cn';

export type DateNavigatorProps = Pick<
  BigCalendarResultHook,
  | 'view'
  | 'selectedDate'
  | 'weekStartsOn'
  | 'rangeDays'
  | 'setSelectedDate'
  | 'goToPrevious'
  | 'goToNext'
>;

const LABEL =
  'px-3 py-1.5 text-base md:text-lg font-medium text-text-primary';
const NAV =
  'size-9 md:size-10 xl:border-transparent xl:bg-transparent xl:hover:bg-secondary xl:active:bg-secondary-active';
const ICON = {
  className: 'size-5 md:size-6 text-text-tertiary rtl:rotate-180',
  weight: 'regular' as const
};

function DateNavigatorPicker(props: {
  label: string;
  selectedDate: DateNavigatorProps['selectedDate'];
  setSelectedDate: DateNavigatorProps['setSelectedDate'];
}) {
  const simpleDatePicker = useSimpleDatePicker({
    value: props.selectedDate,
    onChange: (date) => props.setSelectedDate(date ?? undefined)
  });

  return (
    <Popover
      open={simpleDatePicker.isOpen}
      onOpenChange={simpleDatePicker.setIsOpen}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'inline-flex cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-background-elevated focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-default',
            LABEL
          )}
        >
          {props.label}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="z-[100] p-0 duration-100 sm:w-[260px]"
        align="center"
        sideOffset={6}
      >
        <CalendarContent
          simpleDatePicker={simpleDatePicker}
          selectedDate={props.selectedDate}
        />
      </PopoverContent>
    </Popover>
  );
}

export function DateNavigator(props: DateNavigatorProps) {
  const { t, i18n } = useTranslation();
  const { bindPress } = useMouseImmediatePress();
  const picker = props.view === 'range' || props.view === 'doctor';
  const label = rangeText(
    props.view,
    props.selectedDate,
    props.weekStartsOn,
    i18n.language === 'ar' ? ar : enUS,
    props.rangeDays
  );

  return (
    <div className="flex items-center">
      <IconButton
        {...bindPress(props.goToPrevious)}
        variant="outline"
        size="equal"
        icon={CaretLeftIcon}
        iconProps={ICON}
        tooltip={t('common.tooltips.previous')}
        className={NAV}
      />
      {picker ? (
        <DateNavigatorPicker
          label={label}
          selectedDate={props.selectedDate}
          setSelectedDate={props.setSelectedDate}
        />
      ) : (
        <span className={cn(LABEL, 'text-center')}>{label}</span>
      )}
      <IconButton
        {...bindPress(props.goToNext)}
        variant="outline"
        size="equal"
        icon={CaretRightIcon}
        iconProps={ICON}
        tooltip={t('common.tooltips.next')}
        className={NAV}
      />
    </div>
  );
}
